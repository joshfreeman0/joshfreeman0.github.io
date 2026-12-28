(function () {
  'use strict';

  var places = window.JF_US_PLACES || [];
  var diamond = window.JF_US_DIAMOND || [];
  var mapEl = document.getElementById('us-map');
  if (!mapEl || typeof L === 'undefined') {
    if (mapEl) mapEl.textContent = 'The map could not be loaded.';
    return;
  }

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var map = L.map('us-map', {
    zoomControl: false,
    attributionControl: false,
    worldCopyJump: false,
    tap: true
  }).setView([38.89315, -77.04073], 11);
  L.control.attribution({ prefix: false, position: 'bottomright' }).addTo(map);

  var satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Imagery © Esri',
    maxZoom: 18
  });
  var streets = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap',
    maxZoom: 19
  });
  satellite.addTo(map);

  var diamondLayer = L.polygon(diamond, {
    color: '#f0d078',
    weight: 2,
    fillColor: '#d4aa37',
    fillOpacity: 0.18
  }).addTo(map);
  diamondLayer.bindTooltip('The Diamond', { permanent: false, direction: 'center', className: 'us-tip' });

  var markers = {};
  var labels = {};
  var selected = null;
  var stones = window.JF_BOUNDARY_STONES || [];
  var stoneLayer = L.layerGroup();
  var stoneMarkers = [];
  var STONE_ZOOM = 10;

  function stoneColor(status) {
    if (status === 'missing') return '#c43b4e';
    if (status === 'replaced') return '#e06a1c';
    if (status === 'damaged') return '#f0c14a';
    return '#f4f1ea';
  }

  function stonesVisible() {
    return map.getZoom() >= STONE_ZOOM;
  }

  function refreshStones() {
    if (stonesVisible()) {
      if (!map.hasLayer(stoneLayer)) stoneLayer.addTo(map);
      var jones = markers['jones-point'];
      if (jones && jones.bringToFront) jones.bringToFront();
    } else if (map.hasLayer(stoneLayer)) {
      map.removeLayer(stoneLayer);
    }
  }

  function fillStone(stone) {
    var card = document.getElementById('placeCard');
    card.classList.add('open');
    document.getElementById('placeName').textContent = stone.short;
    document.getElementById('placeSub').textContent = stone.name + (stone.approx ? ' · approximate coordinates' : '');
    document.getElementById('placeSummary').textContent = stone.note;
    var source = document.getElementById('placeSource');
    source.href = stone.href;
    source.textContent = 'Stone details';
    var actions = document.getElementById('placeActions');
    actions.innerHTML = '';
    [
      { href: '/us/boundary-stones/', label: 'All boundary stones' },
      { href: '/us/', label: 'Jones Point' }
    ].forEach(function (link) {
      var a = document.createElement('a');
      a.href = link.href;
      a.textContent = link.label;
      actions.appendChild(a);
    });
    document.querySelectorAll('.place-chip').forEach(function (chip) {
      chip.classList.remove('on');
    });
  }

  function colorFor(place) {
    if (place.kind === 'start') return '#d4aa37';
    if (place.kind === 'space') return '#9ec5f0';
    if (place.kind === 'energy') return '#f0c869';
    if (place.kind === 'infra') return '#e8d7a8';
    return '#f4f1ea';
  }

  function shouldLabel(place) {
    var z = map.getZoom();
    var visible = map.getBounds().pad(-0.08).contains([place.lat, place.lon]);
    if (!visible) return false;
    if (z < 5) return false;
    if (place.id === 'jones-point') return true;
    if (selected && selected.id === place.id) return true;
    if (place.id === 'diamond') return false;
    if (place.id === 'capitol') return z >= 12;
    return z >= 6;
  }

  function refreshLabels() {
    places.forEach(function (place) {
      var marker = markers[place.id];
      if (!marker) return;
      if (shouldLabel(place)) {
        if (!labels[place.id]) {
          marker.bindTooltip(place.short || place.name, {
            permanent: true,
            direction: place.id === 'jones-point' || place.id === 'capitol' ? 'left' : 'top',
            offset: [0, -8],
            className: 'us-tip',
            opacity: 1
          });
          labels[place.id] = true;
        }
        marker.openTooltip();
      } else if (labels[place.id]) {
        marker.unbindTooltip();
        labels[place.id] = false;
      }
    });
  }

  function setPressed(id, on) {
    var btn = document.getElementById(id);
    if (btn) btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  function setStyle(kind) {
    if (kind === 'map') {
      if (map.hasLayer(satellite)) map.removeLayer(satellite);
      if (!map.hasLayer(streets)) streets.addTo(map);
    } else {
      if (map.hasLayer(streets)) map.removeLayer(streets);
      if (!map.hasLayer(satellite)) satellite.addTo(map);
    }
    setPressed('styleSat', kind !== 'map');
    setPressed('styleMap', kind === 'map');
  }

  function fly(lat, lon, zoom) {
    if (reduceMotion) map.setView([lat, lon], zoom);
    else map.flyTo([lat, lon], zoom, { duration: 0.65 });
  }

  function showDiamond() {
    map.fitBounds(diamondLayer.getBounds(), { padding: [28, 28], maxZoom: 12 });
  }

  function showNation() {
    var phone = window.innerWidth < 760;
    var center = phone ? [39.5, -96.5] : [39.8, -97.5];
    var zoom = phone ? 3 : 4;
    if (reduceMotion) map.setView(center, zoom);
    else map.flyTo(center, zoom, { duration: 0.65 });
  }

  function fillCard(place) {
    var card = document.getElementById('placeCard');
    card.classList.add('open');
    document.getElementById('placeName').textContent = place.name;
    document.getElementById('placeSub').textContent = place.subtitle || '';
    document.getElementById('placeSummary').textContent = place.summary || '';
    var source = document.getElementById('placeSource');
    source.href = place.source;
    source.textContent = place.sourceLabel || 'Source';
    var actions = document.getElementById('placeActions');
    actions.innerHTML = '';
    (place.links || []).forEach(function (link) {
      var a = document.createElement('a');
      a.href = link.href;
      a.textContent = link.label;
      actions.appendChild(a);
    });
  }

  function openPlace(place, move) {
    selected = place;
    fillCard(place);
    document.querySelectorAll('.place-chip').forEach(function (chip) {
      chip.classList.toggle('on', chip.getAttribute('data-id') === place.id);
    });
    Object.keys(markers).forEach(function (id) {
      var el = markers[id].getElement();
      if (el) el.classList.toggle('is-on', id === place.id);
    });
    if (move !== false) {
      if (place.fitDiamond) showDiamond();
      else fly(place.lat, place.lon, place.zoom || 10);
    }
    refreshLabels();
  }

  places.forEach(function (place) {
    if (place.id === 'diamond') return;
    var marker = L.circleMarker([place.lat, place.lon], {
      radius: place.kind === 'start' ? 9 : 7,
      color: '#13294b',
      weight: 2,
      fillColor: colorFor(place),
      fillOpacity: 0.96
    }).addTo(map);
    marker.on('click', function () { openPlace(place); });
    markers[place.id] = marker;
    if (place.id === 'jones-point' && marker.setZIndexOffset) marker.setZIndexOffset(600);
  });

  stones.forEach(function (stone) {
    var isSouth = stone.id === 'SOUTH';
    var marker = L.circleMarker([stone.lat, stone.lon], {
      radius: isSouth ? 14 : 6,
      color: isSouth ? '#f0d078' : '#13294b',
      weight: isSouth ? 3 : 1.5,
      fillColor: stoneColor(stone.status),
      fillOpacity: isSouth ? 0.15 : 0.95
    });
    marker.bindTooltip(stone.short, { direction: 'top', className: 'us-tip', opacity: 1 });
    var hit = L.circleMarker([stone.lat, stone.lon], {
      radius: isSouth ? 18 : 16,
      stroke: false,
      fillColor: '#000000',
      fillOpacity: 0,
      interactive: true
    });
    function openStone(ev) {
      if (ev && ev.originalEvent) L.DomEvent.stopPropagation(ev.originalEvent);
      fillStone(stone);
    }
    marker.on('click', openStone);
    hit.on('click', openStone);
    stoneLayer.addLayer(hit);
    stoneLayer.addLayer(marker);
    stoneMarkers.push(marker);
  });

  diamondLayer.on('click', function () {
    var place = places.filter(function (p) { return p.id === 'diamond'; })[0];
    if (place) openPlace(place);
  });

  document.getElementById('styleSat').addEventListener('click', function () { setStyle('sat'); });
  document.getElementById('styleMap').addEventListener('click', function () { setStyle('map'); });
  document.getElementById('zoomIn').addEventListener('click', function () { map.zoomIn(); });
  document.getElementById('zoomOut').addEventListener('click', function () { map.zoomOut(); });
  document.getElementById('viewDiamond').addEventListener('click', function () {
    var place = places.filter(function (p) { return p.id === 'diamond'; })[0];
    if (place) openPlace(place);
    else showDiamond();
  });
  document.getElementById('viewNation').addEventListener('click', function () {
    showNation();
    refreshLabels();
  });

  document.querySelectorAll('.place-chip').forEach(function (chip) {
    chip.addEventListener('click', function () {
      var id = chip.getAttribute('data-id');
      var place = places.filter(function (p) { return p.id === id; })[0];
      if (place) openPlace(place);
    });
  });

  map.on('zoomend', function () { refreshLabels(); refreshStones(); });
  map.on('moveend', refreshLabels);

  map.fitBounds(diamondLayer.getBounds(), { padding: [28, 28], maxZoom: 12 });
  var start = places.filter(function (p) { return p.id === 'jones-point'; })[0];
  if (start) openPlace(start, false);
  setTimeout(function () {
    map.invalidateSize();
    map.fitBounds(diamondLayer.getBounds(), { padding: [28, 28], maxZoom: 12 });
    refreshLabels();
    refreshStones();
  }, 120);
  refreshStones();
})();
