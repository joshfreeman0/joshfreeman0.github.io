(function () {
  'use strict';
  var CHECKOUT_URL = 'https://jf-art-checkout.tesseractprogram.workers.dev/create-checkout-session';
  var CART_KEY = 'jf-art-shop-cart-v1';
  var MAX_QTY = 20;
  var product = window.JF_PRODUCT;
  if (!product || !product.handle) return;

  var state = { products: [], cart: [], busy: false, img: 0 };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(cents) { return '$' + (cents / 100).toFixed(2); }
  function centsOf(price) { return Math.round(Number(price) * 100); }
  function variantLabel(title) {
    if (!title || title === 'Default Title') return 'Standard';
    return title;
  }
  function classify(tags) {
    var t = (tags || []).map(function (x) { return String(x).toLowerCase(); });
    if (t.indexOf('tee') >= 0 || t.indexOf('hoodie') >= 0 || t.indexOf('mug') >= 0) return 'merch';
    if (t.indexOf('photograph') >= 0) return 'photograph';
    return 'painting';
  }
  function present(raw) {
    var category = classify(raw.tags);
    var stripped = String(raw.title || '').replace(/\s*\|\s*Artist:\s*Josh Freeman\s*$/i, '').trim();
    var m = stripped.match(/^(.*?)\s+[—–-]\s+(Canvas Print|T-Shirt|Hoodie|Mug)\s*$/i);
    var name = (m ? m[1] : stripped).trim();
    var medium = m ? m[2] : '';
    if (/^t-shirt$/i.test(medium)) medium = 'T-Shirt';
    else if (/^hoodie$/i.test(medium)) medium = 'Hoodie';
    else if (/^mug$/i.test(medium)) medium = 'Mug';
    else if (/^canvas print$/i.test(medium)) medium = 'Canvas Print';
    var badge = medium || 'Print';
    if (category === 'painting') badge = 'Painting';
    else if (category === 'photograph') badge = 'Photograph';
    var variants = (raw.variants || []).map(function (v) {
      return { title: variantLabel(v.title), cents: centsOf(v.price), sku: String(v.sku || '') };
    }).filter(function (v) { return v.sku && Number.isFinite(v.cents); });
    return {
      handle: String(raw.handle || ''),
      name: name,
      badge: badge,
      variants: variants,
      images: (raw.images || []).filter(Boolean)
    };
  }

  function loadCart() {
    try {
      var raw = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      if (!Array.isArray(raw)) return [];
      return raw.filter(function (x) {
        return x && typeof x.handle === 'string' && typeof x.sku === 'string' && Number(x.quantity) > 0;
      }).map(function (x) {
        return { handle: x.handle, sku: x.sku, quantity: Math.min(MAX_QTY, Math.floor(Number(x.quantity))) };
      });
    } catch (e) { return []; }
  }
  function saveCart() { localStorage.setItem(CART_KEY, JSON.stringify(state.cart)); }
  function findProduct(handle) {
    for (var i = 0; i < state.products.length; i++) if (state.products[i].handle === handle) return state.products[i];
    if (product.handle === handle) return product;
    return null;
  }
  function findVariant(p, sku) {
    if (!p) return null;
    for (var i = 0; i < p.variants.length; i++) if (p.variants[i].sku === sku) return p.variants[i];
    return null;
  }
  function pruneCart() {
    if (!state.products.length) return;
    state.cart = state.cart.filter(function (line) {
      return !!findVariant(findProduct(line.handle), line.sku);
    });
    saveCart();
  }
  function setError(id, msg) {
    var el = document.getElementById(id);
    if (!el) return;
    if (!msg) { el.hidden = true; el.textContent = ''; return; }
    el.hidden = false;
    el.textContent = msg;
  }
  function say(text) {
    var live = document.getElementById('live');
    if (live) live.textContent = text;
  }
  function selectedVariant() {
    var sel = document.getElementById('variant');
    var i = sel ? Number(sel.value) : 0;
    return product.variants[i] || product.variants[0];
  }
  function showVariant() {
    var v = selectedVariant();
    document.getElementById('price').textContent = money(v.cents);
    document.getElementById('sku').textContent = 'SKU ' + v.sku;
  }
  function showImage(i) {
    if (!product.images.length) return;
    state.img = (i + product.images.length) % product.images.length;
    var img = document.getElementById('hero');
    img.src = product.images[state.img];
    img.alt = product.name + ', ' + product.typeLine + ', photo ' + (state.img + 1) + ' of ' + product.images.length;
    document.querySelectorAll('.thumbs button').forEach(function (btn, idx) {
      btn.setAttribute('aria-current', idx === state.img ? 'true' : 'false');
    });
  }

  function renderCart(focusSku) {
    var count = state.cart.reduce(function (n, l) { return n + l.quantity; }, 0);
    document.getElementById('cart-count').textContent = String(count);
    document.getElementById('open-cart').setAttribute('aria-label', 'Open cart, ' + count + (count === 1 ? ' item' : ' items'));
    var linesEl = document.getElementById('cart-lines');
    var emptyEl = document.getElementById('cart-empty');
    var footEl = document.getElementById('cart-foot');
    var checkout = document.getElementById('checkout');
    if (!state.cart.length) {
      linesEl.innerHTML = '';
      emptyEl.hidden = false;
      footEl.hidden = true;
      checkout.disabled = true;
      return;
    }
    emptyEl.hidden = true;
    footEl.hidden = false;
    var total = 0;
    var blocks = [];
    state.cart.forEach(function (line) {
      var p = findProduct(line.handle);
      var v = findVariant(p, line.sku);
      if (!p || !v) return;
      var lineCents = v.cents * line.quantity;
      total += lineCents;
      var thumb = (p.images && p.images[0]) || '';
      blocks.push('<article class="cart-line" data-handle="' + esc(line.handle) + '" data-sku="' + esc(line.sku) + '">' +
        '<img src="' + esc(thumb) + '" alt="">' +
        '<div class="cart-info"><h3><a href="/shop/' + esc(line.handle) + '/">' + esc(p.name) + '</a></h3>' +
        '<p class="cart-meta">' + esc(p.badge) + ' · ' + esc(v.title) + '</p>' +
        '<p class="cart-each">' + money(v.cents) + ' each · SKU ' + esc(v.sku) + '</p>' +
        '<div class="qty">' +
          '<button type="button" data-act="dec" aria-label="Decrease quantity of ' + esc(p.name) + '">−</button>' +
          '<input class="qty-input" type="number" inputmode="numeric" min="1" max="' + MAX_QTY + '" value="' + line.quantity + '" aria-label="Quantity for ' + esc(p.name) + ', ' + esc(v.title) + '">' +
          '<button type="button" data-act="inc" aria-label="Increase quantity of ' + esc(p.name) + '">+</button>' +
          '<button type="button" class="remove" data-act="remove">Remove</button>' +
        '</div></div>' +
        '<p class="line-total">' + money(lineCents) + '</p></article>');
    });
    if (!blocks.length) {
      linesEl.innerHTML = '';
      emptyEl.hidden = false;
      footEl.hidden = true;
      checkout.disabled = true;
      return;
    }
    linesEl.innerHTML = blocks.join('');
    document.getElementById('subtotal').textContent = money(total);
    checkout.disabled = !!state.busy;
    checkout.textContent = state.busy ? 'Starting checkout…' : 'Checkout with Stripe';
    if (focusSku) {
      var el = linesEl.querySelector('[data-sku="' + CSS.escape(focusSku) + '"] .qty-input');
      if (el) el.focus();
    }
  }

  function setQty(handle, sku, qty) {
    var line = null;
    for (var i = 0; i < state.cart.length; i++) {
      if (state.cart[i].handle === handle && state.cart[i].sku === sku) line = state.cart[i];
    }
    if (!line) return;
    qty = Math.floor(Number(qty));
    if (!Number.isFinite(qty)) qty = line.quantity;
    if (qty < 1) qty = 1;
    if (qty > MAX_QTY) qty = MAX_QTY;
    line.quantity = qty;
    saveCart();
    setError('cart-error', '');
    renderCart(sku);
  }

  function addSelected() {
    var v = selectedVariant();
    var line = null;
    for (var i = 0; i < state.cart.length; i++) {
      if (state.cart[i].handle === product.handle && state.cart[i].sku === v.sku) line = state.cart[i];
    }
    if (line && line.quantity >= MAX_QTY) {
      say(product.name + ' is already at the maximum quantity of ' + MAX_QTY);
      return;
    }
    if (line) line.quantity += 1;
    else state.cart.push({ handle: product.handle, sku: v.sku, quantity: 1 });
    saveCart();
    setError('cart-error', '');
    renderCart();
    say('Added ' + product.name + ', ' + v.title + ', to cart');
    var btn = document.getElementById('add');
    btn.classList.add('added');
    btn.textContent = 'Added';
    setTimeout(function () { btn.classList.remove('added'); btn.textContent = 'Add to cart'; }, 900);
  }

  async function postCheckout(items, errorId) {
    if (state.busy) return;
    state.busy = true;
    setError(errorId, '');
    renderCart();
    var buy = document.getElementById('buy');
    if (buy) { buy.disabled = true; buy.textContent = 'Starting checkout…'; }
    try {
      var res = await fetch(CHECKOUT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ items: items })
      });
      var data = {};
      try { data = await res.json(); } catch (e) { data = {}; }
      if (!res.ok || typeof data.url !== 'string' || !/^https:\/\//i.test(data.url)) {
        setError(errorId, data && data.error ? String(data.error) : 'Checkout could not be started. Please try again.');
        return;
      }
      window.location.href = data.url;
    } catch (err) {
      setError(errorId, 'Checkout could not be reached. Please try again.');
    } finally {
      state.busy = false;
      renderCart();
      if (buy) { buy.disabled = false; buy.textContent = 'Buy now with Stripe'; }
    }
  }

  function buyNow() {
    var v = selectedVariant();
    postCheckout([{ handle: product.handle, sku: v.sku, quantity: 1 }], 'buy-error');
  }
  function checkoutCart() {
    if (!state.cart.length) return;
    postCheckout(state.cart.map(function (line) {
      return { handle: line.handle, sku: line.sku, quantity: line.quantity };
    }), 'cart-error');
  }

  function productUrl() {
    return 'https://joshfreeman.org/shop/' + product.handle + '/';
  }
  async function shareProduct() {
    var btn = document.getElementById('share');
    var url = productUrl();
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name + ' · Josh Freeman', text: product.name, url: url });
        return;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
    try {
      await navigator.clipboard.writeText(url);
    } catch (e) {
      var ta = document.createElement('textarea');
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e2) {}
      document.body.removeChild(ta);
    }
    btn.classList.add('copied');
    btn.textContent = 'Copied';
    say('Link copied');
    setTimeout(function () { btn.classList.remove('copied'); btn.textContent = 'Copy link'; }, 1400);
  }

  function openCart() {
    var drawer = document.getElementById('cart-drawer');
    if (!drawer.open) drawer.showModal();
    renderCart();
  }

  function bind() {
    var sel = document.getElementById('variant');
    if (sel) sel.addEventListener('change', showVariant);
    document.getElementById('add').addEventListener('click', addSelected);
    document.getElementById('buy').addEventListener('click', buyNow);
    document.getElementById('share').addEventListener('click', shareProduct);
    var prev = document.getElementById('prev');
    var next = document.getElementById('next');
    if (prev) prev.addEventListener('click', function () { showImage(state.img - 1); });
    if (next) next.addEventListener('click', function () { showImage(state.img + 1); });
    document.querySelectorAll('.thumbs button').forEach(function (btn) {
      btn.addEventListener('click', function () { showImage(Number(btn.getAttribute('data-img'))); });
    });
    document.getElementById('open-cart').addEventListener('click', openCart);
    document.getElementById('close-cart').addEventListener('click', function () {
      document.getElementById('cart-drawer').close();
    });
    document.getElementById('cart-drawer').addEventListener('click', function (e) {
      if (e.target.id === 'cart-drawer') { e.target.close(); return; }
      var btn = e.target.closest('[data-act]');
      if (!btn) return;
      var line = btn.closest('.cart-line');
      if (!line) return;
      var handle = line.getAttribute('data-handle');
      var sku = line.getAttribute('data-sku');
      var act = btn.getAttribute('data-act');
      if (act === 'remove') {
        state.cart = state.cart.filter(function (l) { return !(l.handle === handle && l.sku === sku); });
        saveCart();
        setError('cart-error', '');
        renderCart();
        say('Removed item from cart');
        return;
      }
      var current = 1;
      for (var i = 0; i < state.cart.length; i++) {
        if (state.cart[i].handle === handle && state.cart[i].sku === sku) current = state.cart[i].quantity;
      }
      if (act === 'dec') setQty(handle, sku, current - 1);
      if (act === 'inc') setQty(handle, sku, current + 1);
    });
    document.getElementById('cart-drawer').addEventListener('change', function (e) {
      if (!e.target.classList.contains('qty-input')) return;
      var line = e.target.closest('.cart-line');
      setQty(line.getAttribute('data-handle'), line.getAttribute('data-sku'), e.target.value);
    });
    document.getElementById('checkout').addEventListener('click', checkoutCart);
  }

  async function init() {
    bind();
    state.cart = loadCart();
    renderCart();
    showVariant();
    try {
      var res = await fetch('/shop/catalog.json', { credentials: 'same-origin' });
      if (!res.ok) throw new Error('catalog ' + res.status);
      var data = await res.json();
      if (!Array.isArray(data)) throw new Error('catalog shape');
      state.products = data.map(present).filter(function (p) { return p.handle && p.variants.length; });
      pruneCart();
      renderCart();
    } catch (err) {
      renderCart();
    }
  }
  init();
})();
