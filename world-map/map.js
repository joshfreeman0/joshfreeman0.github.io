(function () {
  'use strict';
  var places = window.JF_WORLD_PLACES || [];
  var FAV_KEY = 'jf-world-map-favorites';
  var map = L.map('map', { zoomControl: false, worldCopyJump: true }).setView([46.5, 8.5], 4);
  var satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Imagery &copy; Esri',
    maxZoom: 18
  });
  var streets = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19
  });
  satellite.addTo(map);

  var markers = {};
  var selected = null;

  function vrUrl(place) {
    if (place.vr) return place.vr;
    if (place.spot) return '/vr/?spot=' + encodeURIComponent(place.spot);
    return '/vr/?spot=world';
  }

  function loadFavs() {
    try { return JSON.parse(localStorage.getItem(FAV_KEY) || '[]'); } catch (e) { return []; }
  }
  function saveFavs(ids) {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(ids)); } catch (e) {}
  }

  function haversine(a, b) {
    var R = 6371;
    var dLat = (b.lat - a.lat) * Math.PI / 180;
    var dLon = (b.lon - a.lon) * Math.PI / 180;
    var s = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
  }

  function renderFavs() {
    var box = document.getElementById('favList');
    var ids = loadFavs();
    box.innerHTML = '';
    if (!ids.length) {
      box.innerHTML = '<span class="map-note">No favorites yet. Open a place and tap Save favorite.</span>';
      return;
    }
    ids.forEach(function (id) {
      var place = places.find(function (p) { return p.id === id; });
      if (!place) return;
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = place.name;
      b.addEventListener('click', function () { openPlace(place); });
      box.appendChild(b);
    });
  }

  function openPlace(place) {
    selected = place;
    map.flyTo([place.lat, place.lon], Math.max(map.getZoom(), 8), { duration: 0.7 });
    var card = document.getElementById('placeCard');
    card.classList.add('open');
    document.getElementById('placeName').textContent = place.name;
    document.getElementById('placeSub').textContent = place.subtitle || '';
    var page = document.getElementById('placePage');
    if (place.page) {
      page.hidden = false;
      page.href = place.page;
      page.textContent = 'Open ' + place.name;
    } else {
      page.hidden = true;
    }
    var vr = document.getElementById('placeVr');
    vr.href = vrUrl(place);
    vr.textContent = place.spot || place.vr ? 'Open in 3D / VR' : 'Open 3D / VR World';
    var favs = loadFavs();
    document.getElementById('placeFav').textContent = favs.indexOf(place.id) >= 0 ? 'Saved favorite' : 'Save favorite';

    var nearby = places
      .filter(function (p) { return p.id !== place.id; })
      .map(function (p) { return { p: p, d: haversine(place, p) }; })
      .sort(function (a, b) { return a.d - b.d; })
      .slice(0, 4);
    var nearbyBox = document.getElementById('nearbyBox');
    var nearbyList = document.getElementById('nearbyList');
    nearbyList.innerHTML = '';
    nearby.forEach(function (item) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = item.p.name + ' · ' + Math.round(item.d) + ' km';
      b.addEventListener('click', function () { openPlace(item.p); });
      nearbyList.appendChild(b);
    });
    nearbyBox.hidden = nearby.length === 0;
    if (markers[place.id]) markers[place.id].openPopup();
  }

  places.forEach(function (place) {
    var marker = L.circleMarker([place.lat, place.lon], {
      radius: place.kind === 'landmark' ? 6 : 8,
      color: '#13294B',
      weight: 2,
      fillColor: place.kind === 'landmark' ? '#d9822b' : '#C59B27',
      fillOpacity: 0.95
    }).addTo(map);
    marker.bindPopup('<strong>' + place.name + '</strong><br>' + (place.subtitle || ''));
    marker.on('click', function () { openPlace(place); });
    markers[place.id] = marker;
  });

  function setStyle(kind) {
    if (kind === 'map') {
      if (map.hasLayer(satellite)) map.removeLayer(satellite);
      if (!map.hasLayer(streets)) streets.addTo(map);
    } else {
      if (map.hasLayer(streets)) map.removeLayer(streets);
      if (!map.hasLayer(satellite)) satellite.addTo(map);
    }
    document.getElementById('styleSat').setAttribute('aria-pressed', kind === 'sat' ? 'true' : 'false');
    document.getElementById('styleMap').setAttribute('aria-pressed', kind === 'map' ? 'true' : 'false');
  }

  document.getElementById('styleSat').addEventListener('click', function () { setStyle('sat'); });
  document.getElementById('styleMap').addEventListener('click', function () { setStyle('map'); });
  document.getElementById('zoomIn').addEventListener('click', function () { map.zoomIn(); });
  document.getElementById('zoomOut').addEventListener('click', function () { map.zoomOut(); });
  document.getElementById('placeFav').addEventListener('click', function () {
    if (!selected) return;
    var favs = loadFavs();
    var i = favs.indexOf(selected.id);
    if (i >= 0) favs.splice(i, 1);
    else favs.push(selected.id);
    saveFavs(favs);
    document.getElementById('placeFav').textContent = favs.indexOf(selected.id) >= 0 ? 'Saved favorite' : 'Save favorite';
    renderFavs();
  });

  var search = document.getElementById('placeSearch');
  var results = document.getElementById('placeResults');
  function runSearch() {
    var q = (search.value || '').trim().toLowerCase();
    results.innerHTML = '';
    if (!q) { results.classList.remove('open'); return; }
    var hits = places.filter(function (p) {
      return (p.name + ' ' + (p.subtitle || '')).toLowerCase().indexOf(q) >= 0;
    }).slice(0, 8);
    hits.forEach(function (p) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = p.name + ' — ' + (p.subtitle || '');
      b.addEventListener('click', function () {
        search.value = p.name;
        results.classList.remove('open');
        openPlace(p);
      });
      results.appendChild(b);
    });
    results.classList.toggle('open', hits.length > 0);
  }
  search.addEventListener('input', runSearch);
  search.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      var first = results.querySelector('button');
      if (first) first.click();
    }
  });

  renderFavs();
  setTimeout(function () { map.invalidateSize(); }, 80);
})();
