(function () {
  'use strict';
  var places = window.JF_WORLD_PLACES || [];
  var collections = window.JF_WORLD_COLLECTIONS || [];
  var FAV_KEY = 'jf-world-map-favorites';
  var RECENT_KEY = 'jf-world-map-recent';
  var HOME = { lat: 46.5, lon: 8.5, zoom: 4 };
  var map = null;
  var satellite = null;
  var streets = null;
  var layer = null;
  var area = null;
  var selected = null;
  var satOn = true;
  function ensureFlatMap() {
    if (map || typeof L === 'undefined') return map;
    map = L.map('map', { zoomControl: false, worldCopyJump: true }).setView([HOME.lat, HOME.lon], HOME.zoom);
    satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Imagery &copy; Esri', maxZoom: 18
    });
    streets = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>', maxZoom: 19
    });
    satellite.addTo(map);
    layer = L.layerGroup().addTo(map);
    map.on('zoomend moveend', function () { drawPins(); if (document.getElementById('panelDiscover').classList.contains('open')) renderDiscover(); });
    drawPins();
    setTimeout(function () { map.invalidateSize(); }, 80);
    return map;
  }
  window.JF_ensureFlatMap = ensureFlatMap;

  function enterUrl(place) {
    if (place.vr) return place.vr;
    if (place.spot) return '/vr/?spot=' + encodeURIComponent(place.spot);
    return '/vr/?spot=world';
  }
  function vrUrl(place) {
    var base = enterUrl(place);
    return base + (base.indexOf('?') >= 0 ? '&' : '?') + 'full=1&from=map';
  }
  function loadList(key) {
    try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { return []; }
  }
  function saveList(key, ids) {
    try { localStorage.setItem(key, JSON.stringify(ids)); } catch (e) {}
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
  function placeById(id) {
    return places.find(function (p) { return p.id === id; });
  }
  function remember(place) {
    var recent = loadList(RECENT_KEY).filter(function (id) { return id !== place.id; });
    recent.unshift(place.id);
    saveList(RECENT_KEY, recent.slice(0, 8));
    renderSaved();
  }
  function button(label, place) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.addEventListener('click', function () { openPlace(place); });
    return b;
  }
  function fillList(el, ids, empty) {
    el.innerHTML = '';
    var shown = 0;
    ids.forEach(function (id) {
      var place = typeof id === 'string' ? placeById(id) : id;
      if (!place) return;
      el.appendChild(button(place.name, place));
      shown++;
    });
    if (!shown) el.innerHTML = '<span class="note">' + empty + '</span>';
  }
  function renderSaved() {
    fillList(document.getElementById('favList'), loadList(FAV_KEY), 'No favorites yet.');
    fillList(document.getElementById('recentList'), loadList(RECENT_KEY), 'No places visited yet.');
  }
  function renderDiscover() {
    var origin = selected || (map ? { lat: map.getCenter().lat, lon: map.getCenter().lng } : HOME);
    var nearby = places.map(function (p) { return { p: p, d: haversine(origin, p) }; })
      .sort(function (a, b) { return a.d - b.d; })
      .filter(function (item) { return !selected || item.p.id !== selected.id; })
      .slice(0, 5);
    var box = document.getElementById('nearbyList');
    box.innerHTML = '';
    nearby.forEach(function (item) {
      box.appendChild(button(item.p.name + ' · ' + Math.round(item.d) + ' km', item.p));
    });
    var host = document.getElementById('collections');
    host.innerHTML = '';
    collections.forEach(function (col) {
      var h = document.createElement('h2');
      h.textContent = col.name;
      host.appendChild(h);
      var row = document.createElement('div');
      row.className = 'chip-row';
      places.filter(function (p) { return p.group === col.id; }).forEach(function (p) {
        row.appendChild(button(p.name, p));
      });
      host.appendChild(row);
    });
  }
  function renderSearch(query) {
    var q = (query || '').trim().toLowerCase();
    var hits = !q ? places.slice(0, 8) : places.filter(function (p) {
      return (p.name + ' ' + (p.subtitle || '') + ' ' + (p.description || '')).toLowerCase().indexOf(q) >= 0;
    }).sort(function (a, b) {
      var an = a.name.toLowerCase().indexOf(q) === 0 ? 0 : a.name.toLowerCase().indexOf(q) >= 0 ? 1 : 2;
      var bn = b.name.toLowerCase().indexOf(q) === 0 ? 0 : b.name.toLowerCase().indexOf(q) >= 0 ? 1 : 2;
      return an - bn;
    }).slice(0, 8);
    var box = document.getElementById('searchList');
    box.innerHTML = '';
    hits.forEach(function (p) { box.appendChild(button(p.name + ' — ' + (p.subtitle || ''), p)); });
  }
  function showTab(name) {
    ['Search', 'Discover', 'Saved'].forEach(function (label) {
      var on = label.toLowerCase() === name;
      document.getElementById('tab' + label).setAttribute('aria-selected', on ? 'true' : 'false');
      document.getElementById('panel' + label).classList.toggle('open', on);
    });
    if (name === 'discover') renderDiscover();
    if (name === 'saved') renderSaved();
  }
  function pinIcon(place, withName) {
    var on = selected && selected.id === place.id;
    var name = withName ? '<span class="pin-name">' + place.name + '</span>' : '';
    return L.divIcon({
      className: 'pin',
      html: '<span class="pin-dot' + (place.kind === 'landmark' ? ' landmark' : '') + (on ? ' on' : '') + '"></span>' + name,
      iconSize: [14, 14],
      iconAnchor: [7, 7]
    });
  }
  function drawPins() {
    if (!map || !layer) return;
    layer.clearLayers();
    var zoom = map.getZoom();
    var showNames = zoom >= 6;
    var visible = places.filter(function (p) {
      if (selected && p.id === selected.id) return true;
      if (zoom < 5 && p.kind === 'landmark') return false;
      return true;
    });
    if (zoom < 5) {
      var clusters = {};
      visible.forEach(function (p) {
        var key = Math.round(p.lat / 4) + ':' + Math.round(p.lon / 4);
        (clusters[key] || (clusters[key] = [])).push(p);
      });
      Object.keys(clusters).forEach(function (key) {
        var group = clusters[key];
        if (group.length === 1 || (selected && group.some(function (p) { return p.id === selected.id; }) && group.length < 3)) {
          group.forEach(addPin);
          return;
        }
        var lat = 0, lon = 0;
        group.forEach(function (p) { lat += p.lat; lon += p.lon; });
        var marker = L.marker([lat / group.length, lon / group.length], {
          icon: L.divIcon({ className: 'pin', html: '<span class="cluster">' + group.length + '</span>', iconSize: [28, 28], iconAnchor: [14, 14] })
        });
        marker.on('click', function () { map.setView([lat / group.length, lon / group.length], Math.min(7, zoom + 2)); });
        layer.addLayer(marker);
        if (selected) group.forEach(function (p) { if (p.id === selected.id) addPin(p); });
      });
    } else {
      visible.forEach(addPin);
    }
    function addPin(place) {
      var marker = L.marker([place.lat, place.lon], { icon: pinIcon(place, showNames || (selected && selected.id === place.id)), zIndexOffset: selected && selected.id === place.id ? 600 : 0 });
      marker.on('click', function () { openPlace(place); });
      layer.addLayer(marker);
    }
  }
  function keepPinVisible() {
    if (!selected) return;
    var card = document.getElementById('placeCard');
    if (!card.classList.contains('open')) return;
    var point = map.latLngToContainerPoint([selected.lat, selected.lon]);
    var limit = card.offsetTop - 28;
    if (point.y > limit) map.panBy([0, point.y - Math.max(56, limit - 40)], { animate: true });
  }
  function openPlace(place) {
    selected = place;
    remember(place);
    if (map) {
      map.flyTo([place.lat, place.lon], Math.max(map.getZoom(), 8), { duration: 0.7 });
      map.once('moveend', keepPinVisible);
      if (area) { map.removeLayer(area); area = null; }
      if (place.radiusKm) {
        area = L.circle([place.lat, place.lon], { radius: place.radiusKm * 1000, color: '#C59B27', weight: 2, fillColor: '#C59B27', fillOpacity: 0.12 }).addTo(map);
      }
    }
    if (window.JF_ATLAS && window.JF_ATLAS.focus) window.JF_ATLAS.focus(place);
    document.body.classList.add('place-open');
    document.getElementById('placeCard').classList.add('open');
    document.getElementById('placeName').textContent = place.name;
    document.getElementById('placeSub').textContent = place.subtitle || '';
    document.getElementById('placeDesc').textContent = place.description || place.subtitle || '';
    var page = document.getElementById('placePage');
    page.hidden = !place.page;
    if (place.page) { page.href = place.page; page.textContent = 'Open ' + place.name; }
    var vr = document.getElementById('placeVr');
    vr.href = vrUrl(place);
    var enter = document.getElementById('placeEnter');
    if (enter) enter.href = enterUrl(place);
    var favs = loadList(FAV_KEY);
    document.getElementById('placeFav').textContent = favs.indexOf(place.id) >= 0 ? 'Saved' : 'Save';
    if (map) drawPins();
    renderDiscover();
    if (window.JF_ATLAS && window.JF_ATLAS.resize) setTimeout(function () { window.JF_ATLAS.resize(); }, 30);
  }
  window.JF_openPlace = openPlace;

  document.getElementById('zoomIn').onclick = function () {
    if (window.JF_ATLAS && window.JF_ATLAS.active()) window.JF_ATLAS.zoom(1);
    else if (map) map.zoomIn();
  };
  document.getElementById('zoomOut').onclick = function () {
    if (window.JF_ATLAS && window.JF_ATLAS.active()) window.JF_ATLAS.zoom(-1);
    else if (map) map.zoomOut();
  };
  document.getElementById('recenter').onclick = function () {
    if (window.JF_ATLAS && window.JF_ATLAS.active()) window.JF_ATLAS.recenter(selected);
    else if (selected && map) map.flyTo([selected.lat, selected.lon], Math.max(map.getZoom(), 8), { duration: 0.5 });
    else if (map) map.flyTo([HOME.lat, HOME.lon], HOME.zoom, { duration: 0.5 });
  };
  document.getElementById('styleToggle').onclick = function () {
    if (!map) return;
    satOn = !satOn;
    if (satOn) { map.removeLayer(streets); satellite.addTo(map); }
    else { map.removeLayer(satellite); streets.addTo(map); }
    this.setAttribute('aria-pressed', satOn ? 'true' : 'false');
    this.textContent = satOn ? 'Sat' : 'Map';
  };
  document.getElementById('placeFav').onclick = function () {
    if (!selected) return;
    var favs = loadList(FAV_KEY);
    var i = favs.indexOf(selected.id);
    if (i >= 0) favs.splice(i, 1); else favs.push(selected.id);
    saveList(FAV_KEY, favs);
    document.getElementById('placeFav').textContent = favs.indexOf(selected.id) >= 0 ? 'Saved' : 'Save';
    renderSaved();
  };
  document.getElementById('randomPlace').onclick = function () {
    openPlace(places[Math.floor(Math.random() * places.length)]);
  };
  document.getElementById('tabSearch').onclick = function () { showTab('search'); };
  document.getElementById('tabDiscover').onclick = function () { showTab('discover'); };
  document.getElementById('tabSaved').onclick = function () { showTab('saved'); };

  var search = document.getElementById('placeSearch');
  search.addEventListener('input', function () { renderSearch(search.value); showTab('search'); });
  search.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    var first = document.querySelector('#searchList button');
    if (first) first.click();
  });

  var Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (Speech) {
    var voice = document.getElementById('voiceBtn');
    voice.hidden = false;
    voice.onclick = function () {
      var rec = new Speech();
      rec.lang = 'en-US';
      rec.onresult = function (ev) {
        search.value = ev.results[0][0].transcript;
        renderSearch(search.value);
        showTab('search');
      };
      rec.start();
    };
  }

  renderSearch('');
  renderDiscover();
  renderSaved();
})();
