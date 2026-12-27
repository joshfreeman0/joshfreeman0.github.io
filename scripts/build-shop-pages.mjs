#!/usr/bin/env node
// Generate static /shop/<handle>/index.html pages from shop/catalog.json.
// Usage: node scripts/build-shop-pages.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CATALOG = path.join(ROOT, 'shop/catalog.json');
const SHOP = path.join(ROOT, 'shop');
const SITE = 'https://joshfreeman.org';

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}
function money(price) {
  return '$' + Number(price).toFixed(2);
}
function variantLabel(title) {
  if (!title || title === 'Default Title') return 'Standard';
  return title;
}
function classify(tags) {
  const t = (tags || []).map((x) => String(x).toLowerCase());
  if (t.includes('tee') || t.includes('hoodie') || t.includes('mug')) return 'merch';
  if (t.includes('photograph')) return 'photograph';
  return 'painting';
}
function present(raw) {
  const category = classify(raw.tags);
  const stripped = String(raw.title || '').replace(/\s*\|\s*Artist:\s*Josh Freeman\s*$/i, '').trim();
  const m = stripped.match(/^(.*?)\s+[—–-]\s+(Canvas Print|T-Shirt|Hoodie|Mug)\s*$/i);
  const name = (m ? m[1] : stripped).trim();
  let medium = m ? m[2] : '';
  if (/^t-shirt$/i.test(medium)) medium = 'T-Shirt';
  else if (/^hoodie$/i.test(medium)) medium = 'Hoodie';
  else if (/^mug$/i.test(medium)) medium = 'Mug';
  else if (/^canvas print$/i.test(medium)) medium = 'Canvas Print';
  let badge = medium || 'Print';
  if (category === 'painting') badge = 'Painting';
  else if (category === 'photograph') badge = 'Photograph';
  const typeLine = category === 'merch' ? (medium || 'Merch') : 'Canvas print';
  const variants = (raw.variants || []).map((v) => ({
    title: variantLabel(v.title),
    price: String(v.price),
    cents: Math.round(Number(v.price) * 100),
    sku: String(v.sku || '')
  })).filter((v) => v.sku && Number.isFinite(v.cents));
  const images = (raw.images || []).filter(Boolean);
  return { handle: String(raw.handle || ''), name, medium, badge, typeLine, category, variants, images, rawTitle: raw.title };
}
function optionSummary(p) {
  return p.variants.map((v) => v.title + ' ' + money(v.price)).join(', ');
}
function description(p) {
  const kind = p.category === 'merch' ? p.typeLine.toLowerCase() : 'canvas print';
  return p.name + ' ' + kind + ' by Josh Freeman. ' + optionSummary(p) + '. Printed to order. Ships in the United States.';
}
function pageHtml(p) {
  const url = SITE + '/shop/' + p.handle + '/';
  const image = p.images[0];
  const desc = description(p);
  const title = p.name + ' — ' + p.typeLine + ' · Josh Freeman';
  const v0 = p.variants[0];
  const multi = p.images.length > 1;
  const variantControl = p.variants.length > 1
    ? `<div class="field"><label for="variant">${p.category === 'merch' ? 'Size' : 'Size'}</label>
        <select class="variant" id="variant">${p.variants.map((v, i) =>
          `<option value="${i}">${esc(v.title)} — ${esc(money(v.price))}</option>`
        ).join('')}</select></div>`
    : (v0.title !== 'Standard'
      ? `<p class="only-variant">${esc(v0.title)}</p>`
      : '');
  const thumbs = multi
    ? `<div class="thumbs" role="list">${p.images.map((src, i) =>
        `<button type="button" data-img="${i}" aria-current="${i === 0 ? 'true' : 'false'}" aria-label="Photo ${i + 1} of ${p.images.length}"><img src="${esc(src)}" alt=""></button>`
      ).join('')}</div>`
    : '';
  const nav = multi
    ? `<button type="button" class="img-nav prev" id="prev" aria-label="Previous photo">‹</button>
       <button type="button" class="img-nav next" id="next" aria-label="Next photo">›</button>`
    : '';
  const embedded = {
    handle: p.handle,
    name: p.name,
    badge: p.badge,
    typeLine: p.typeLine,
    variants: p.variants.map((v) => ({ title: v.title, cents: v.cents, sku: v.sku })),
    images: p.images
  };
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(url)}">
<meta name="theme-color" content="#13294b">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Josh Freeman">
<meta property="og:title" content="${esc(p.name + ' — ' + p.typeLine)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:alt" content="${esc(p.name + ', ' + p.typeLine + ' by Josh Freeman')}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(p.name + ' — ' + p.typeLine)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(image)}">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='12' fill='%2313294b'/%3E%3Ctext x='32' y='43' font-family='Georgia,serif' font-size='30' text-anchor='middle' fill='%23f4f1ea'%3EJF%3C/text%3E%3C/svg%3E">
<link rel="stylesheet" href="/site-chrome.css">
<link rel="stylesheet" href="/shop/product.css">
</head>
<body>
<nav class="topnav" aria-label="Site navigation">
  <div class="topnav-inner">
    <a class="brand" href="/"><span class="diamond" aria-hidden="true"></span>joshfreeman.org</a>
    <button type="button" class="search-toggle" id="searchToggle" aria-label="Search joshfreeman.org" aria-expanded="false" aria-controls="navSearch">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
      </button>
    <div class="navlinks">
      <a href="/">Home</a>
      <a href="/us/">United States</a>
      <a href="/gallery/">Gallery</a>
      <a href="/shop/" aria-current="page">Shop</a>
      <a href="/world-map/"><span class="nav-long">3D / VR World Map</span><span class="nav-short">3D / VR</span></a>
      <a href="/projects/">Projects</a>
    </div>
  </div>
  <div class="nav-search" id="navSearch">
    <div data-site-search="nav"></div>
  </div>
</nav>
<div class="shop-cart-bar">
  <button type="button" class="cart-btn" id="open-cart" aria-haspopup="dialog" aria-controls="cart-drawer">Cart <span class="n" id="cart-count">0</span></button>
</div>
<div class="wrap">
  <a class="back" href="/shop/">← All Prints</a>
  <div class="layout">
    <section class="gallery" aria-label="Artwork photos">
      <div class="stage">
        <img id="hero" src="${esc(image)}" alt="${esc(p.name + ', ' + p.typeLine)}" decoding="async">
        ${nav}
      </div>
      ${thumbs}
    </section>
    <section class="panel">
      <span class="badge ${esc(p.category)}">${esc(p.badge)}</span>
      <h1>${esc(p.name)}</h1>
      <p class="type-line">${esc(p.typeLine)} by Josh Freeman</p>
      <p class="price" id="price">${esc(money(v0.price))}</p>
      <p class="sku" id="sku">SKU ${esc(v0.sku)}</p>
      ${variantControl}
      <div class="actions">
        <button type="button" class="buy" id="buy">Buy now with Stripe</button>
        <button type="button" class="add" id="add">Add to cart</button>
        <button type="button" class="share" id="share">Copy link</button>
      </div>
      <p class="buy-error" id="buy-error" hidden role="alert"></p>
      <p class="note">Printed to order. Free US shipping included. Prices are in US dollars.</p>
    </section>
  </div>
  <footer>
    <div>Prints and goods by Josh Freeman.</div>
    <div><a href="/shop/">All Prints</a> · <a href="/gallery/">Gallery</a> · <a href="mailto:josh@joshfreeman.org">josh@joshfreeman.org</a></div>
  </footer>
</div>
<dialog class="drawer" id="cart-drawer" aria-labelledby="cart-title">
  <div class="drawer-inner">
    <div class="drawer-head">
      <h2 id="cart-title">Cart</h2>
      <button type="button" class="icon-btn" id="close-cart" aria-label="Close cart">✕</button>
    </div>
    <p id="cart-empty" class="cart-empty" hidden>Your cart is empty. Add a print or a piece of merch to check out.</p>
    <div id="cart-lines"></div>
    <div class="cart-foot" id="cart-foot" hidden>
      <div class="subrow"><span>Subtotal</span><strong id="subtotal">$0.00</strong></div>
      <p class="ship">Free US shipping included.</p>
      <p class="cart-error" id="cart-error" hidden role="alert"></p>
      <button type="button" class="checkout" id="checkout">Checkout with Stripe</button>
    </div>
  </div>
</dialog>
<div id="live" class="sr-only" aria-live="polite"></div>
<noscript>
  <p class="note">${esc(p.name)} is available from the <a href="/shop/">shop</a>. Enable JavaScript to choose a size and check out.</p>
</noscript>
<script>window.JF_PRODUCT = ${JSON.stringify(embedded)};</script>
<script src="/site-chrome.js"></script>
<script src="/search.js" defer></script>
<script src="/shop/product.js" defer></script>
</body>
</html>
`;
}

const catalog = JSON.parse(fs.readFileSync(CATALOG, 'utf8'));
if (!Array.isArray(catalog)) throw new Error('catalog.json must be an array');

const products = catalog.map(present).filter((p) => p.handle && p.variants.length && p.images.length);
if (products.length !== catalog.length) {
  throw new Error('Every catalog item needs a handle, variants, and images');
}

const keep = new Set(products.map((p) => p.handle));
for (const entry of fs.readdirSync(SHOP, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  if (entry.name === 'images') continue;
  if (!keep.has(entry.name)) {
    fs.rmSync(path.join(SHOP, entry.name), { recursive: true, force: true });
  }
}

for (const p of products) {
  if (!/^https:\/\//i.test(p.images[0])) throw new Error(p.handle + ' primary image is not https');
  const dir = path.join(SHOP, p.handle);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), pageHtml(p));
}

const sitemapPath = path.join(ROOT, 'sitemap.xml');
let sitemap = fs.readFileSync(sitemapPath, 'utf8');
sitemap = sitemap.replace(/\n<url><loc>https:\/\/joshfreeman\.org\/shop\/[^<]+<\/loc><\/url>/g, '');
const productUrls = products.map((p) => `<url><loc>${SITE}/shop/${p.handle}/</loc></url>`).join('\n');
if (!sitemap.includes('https://joshfreeman.org/shop/</loc>')) {
  throw new Error('sitemap.xml is missing the shop listing URL');
}
sitemap = sitemap.replace(
  '<url><loc>https://joshfreeman.org/shop/</loc></url>',
  '<url><loc>https://joshfreeman.org/shop/</loc></url>\n' + productUrls
);
fs.writeFileSync(sitemapPath, sitemap.endsWith('\n') ? sitemap : sitemap + '\n');

console.log('Wrote', products.length, 'product pages');
