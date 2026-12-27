(function () {
  'use strict';

  var BLOC_COLORS = {};
  var DATA = null;
  var GEO = null;
  var byCode = {};
  var selected = 'DN0';
  var activeBloc = 'all';

  var EU_ZONES = {
    'Northern & Baltic': 1,
    'Western & Atlantic': 1,
    'Central & Danube Core': 1,
    'Central-East & Carpathian': 1,
    'Southern & Mediterranean': 1
  };

  function $(id) { return document.getElementById(id); }
  function fmt(n) { return Number(n).toLocaleString('en-US'); }

  function syncNavOffset() {
    var bar = document.querySelector('.topbar');
    if (!bar) return;
    var offset = Math.ceil(bar.getBoundingClientRect().height) + 12;
    document.documentElement.style.setProperty('--nav-offset', offset + 'px');
  }

  function flashSection(el) {
    if (!el) return;
    el.classList.remove('nav-flash');
    void el.offsetWidth;
    el.classList.add('nav-flash');
    window.setTimeout(function () { el.classList.remove('nav-flash'); }, 1000);
  }

  function bindNavJumps() {
    document.querySelectorAll('.nav-links a[href^="#"], a.hero-map-preview[href^="#"]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        var hash = link.getAttribute('href');
        if (!hash || hash === '#') return;
        var target = document.querySelector(hash);
        if (!target) return;
        e.preventDefault();
        syncNavOffset();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        history.replaceState(null, '', hash);
        flashSection(target);
      });
    });
  }

  function watchTopbar() {
    var bar = document.querySelector('.topbar');
    syncNavOffset();
    if (bar && typeof ResizeObserver === 'function') {
      new ResizeObserver(syncNavOffset).observe(bar);
    }
  }

  watchTopbar();
  bindNavJumps();
  window.addEventListener('load', syncNavOffset);
  window.addEventListener('resize', syncNavOffset);
  window.addEventListener('orientationchange', syncNavOffset);

  function blocGroup(bloc) {
    if (EU_ZONES[bloc]) return 'eu';
    if (bloc === 'United Kingdom' || bloc === 'EFTA') return 'uk-efta';
    if (bloc === 'Ukraine' || bloc === 'Belarus' || bloc === 'European Russia' || bloc === 'Asian Russia') return 'east';
    if (bloc === 'Western Balkans & Moldova' || bloc === 'Caucasus' || bloc === 'Microstates' || bloc === 'European Turkey') return 'balkans';
    return 'all';
  }

  function projectFactory(lon0, lat0, lon1, lat1, x0, y0, x1, y1) {
    return function (lon, lat) {
      var x = x0 + (lon - lon0) / (lon1 - lon0) * (x1 - x0);
      var y = y1 - (lat - lat0) / (lat1 - lat0) * (y1 - y0);
      return [x, y];
    };
  }

  function ringPath(ring, proj) {
    if (!ring || !ring.length) return '';
    var d = '';
    for (var i = 0; i < ring.length; i++) {
      var p = proj(ring[i][0], ring[i][1]);
      d += (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1);
    }
    return d + 'Z';
  }

  function geomPath(geom, proj) {
    if (!geom) return '';
    var d = '';
    if (geom.type === 'Polygon') {
      geom.coordinates.forEach(function (ring) { d += ringPath(ring, proj); });
    } else if (geom.type === 'MultiPolygon') {
      geom.coordinates.forEach(function (poly) {
        poly.forEach(function (ring) { d += ringPath(ring, proj); });
      });
    }
    return d;
  }

  function inWindow(geom, lon0, lat0, lon1, lat1) {
    var coords = [];
    function walk(c) {
      if (typeof c[0] === 'number') coords.push(c);
      else c.forEach(walk);
    }
    walk(geom.coordinates);
    return coords.some(function (p) {
      return p[0] >= lon0 && p[0] <= lon1 && p[1] >= lat0 && p[1] <= lat1;
    });
  }

  function showTip(evt, html) {
    var tip = $('tooltip');
    tip.innerHTML = html;
    tip.style.display = 'block';
    tip.style.left = Math.min(window.innerWidth - 280, evt.clientX + 14) + 'px';
    tip.style.top = Math.min(window.innerHeight - 90, evt.clientY + 14) + 'px';
  }
  function hideTip() { $('tooltip').style.display = 'none'; }

  function tipHtml(code) {
    if (code === 'DN0') return '<b>DN0 · Danubia</b><br>Federal capital chair · non-voting';
    var r = byCode[code];
    if (!r) return code;
    return '<b>' + r.code + ' · ' + r.name + '</b><br>' + r.country + ' · ' + r.bloc +
      '<br>Population ' + fmt(r.population) +
      '<br>Senate ' + r.senate + ' · House ' + r.house + ' · Total ' + r.total_seats;
  }

  function selectCode(code) {
    selected = code;
    document.querySelectorAll('.region').forEach(function (el) {
      el.classList.toggle('selected', el.getAttribute('data-code') === code);
    });
    var panel = $('detailPanel');
    if (code === 'DN0') {
      panel.innerHTML = '<span class="detail-badge dn0">DN0 · Federal chair</span>' +
        '<div class="detail-title">Danubia Federal Capital District</div>' +
        '<div class="detail-meta">Sui generis territory · 48.0067° N, 17.1605° E</div>' +
        '<div class="detail-row"><b>Role:</b> Non-voting presiding chair for the all-Europe Parliament.</div>' +
        '<div class="detail-row"><b>Seats:</b> Senate 0 · House 0. Danubia hosts the chamber and does not add a vote for Austria, Slovakia, or Hungary.</div>';
      return;
    }
    var r = byCode[code];
    if (!r) return;
    panel.innerHTML = '<span class="detail-badge">' + r.code + '</span>' +
      '<div class="detail-title">' + r.name + '</div>' +
      '<div class="detail-meta">' + r.country + ' · ' + r.bloc + '</div>' +
      '<div class="detail-row"><b>Status:</b> ' + r.status + '</div>' +
      '<div class="detail-row"><b>Population:</b> ' + fmt(r.population) + ' · ' + r.population_source + '</div>' +
      (r.cities ? '<div class="detail-row"><b>Places:</b> ' + r.cities + '</div>' : '') +
      '<div class="seat-pills"><span class="seat-pill">Senate ' + r.senate + '</span><span class="seat-pill">House ' + r.house + '</span><span class="seat-pill">Total ' + r.total_seats + '</span></div>';
  }

  function matchesFilter(code) {
    if (code === 'DN0') return true;
    var r = byCode[code];
    if (!r) return false;
    if (activeBloc !== 'all' && blocGroup(r.bloc) !== activeBloc) return false;
    var q = ($('mapSearch').value || '').trim().toLowerCase();
    if (!q) return true;
    var hay = (r.code + ' ' + r.name + ' ' + r.country + ' ' + r.bloc + ' ' + (r.cities || '')).toLowerCase();
    return hay.indexOf(q) >= 0;
  }

  function applyFilter() {
    var first = null;
    document.querySelectorAll('.region').forEach(function (el) {
      var code = el.getAttribute('data-code');
      var ok = matchesFilter(code);
      el.classList.toggle('dim', !ok);
      if (ok && code !== 'DN0' && !first) first = code;
    });
    var q = ($('mapSearch').value || '').trim();
    if (q && first) selectCode(first);
  }

  function drawMap() {
    var svg = $('europeMap');
    var main = projectFactory(-25, 34, 50, 72, 18, 22, 760, 690);
    var html = '<rect x="0" y="0" width="1120" height="720" fill="#D7E3EF"/>';
    html += '<text x="18" y="16" font-family="Georgia,serif" font-size="13" font-weight="700" fill="#13294B">All-Europe NUTS-1 constituencies</text>';

    GEO.features.forEach(function (f) {
      var code = f.properties.code;
      var r = byCode[code];
      if (!r) return;
      var asian = r.bloc === 'Asian Russia';
      var overseas = code === 'FRY' || code === 'ES7' || code === 'PT2' || code === 'PT3';
      if (asian || overseas) return;
      if (!inWindow(f.geometry, -26, 33, 52, 73)) return;
      html += '<path class="region" data-code="' + code + '" d="' + geomPath(f.geometry, main) +
        '" fill="' + (BLOC_COLORS[r.bloc] || '#13294B') + '"><title>' + code + ' ' + r.name + '</title></path>';
    });

    var dn = main(17.1605, 48.0067);
    html += '<g class="region" data-code="DN0" tabindex="0" role="button" aria-label="DN0 Danubia">' +
      '<polygon points="' + dn[0] + ',' + (dn[1] - 8) + ' ' + (dn[0] + 8) + ',' + dn[1] + ' ' + dn[0] + ',' + (dn[1] + 8) + ' ' + (dn[0] - 8) + ',' + dn[1] +
      '" fill="#C59B27" stroke="#0B1A32" stroke-width="1.4"/>' +
      '<text x="' + (dn[0] + 12) + '" y="' + (dn[1] + 4) + '" font-size="11" font-weight="700" fill="#13294B">DN0</text></g>';

    function inset(id, x, y, w, h, title, lon0, lat0, lon1, lat1, codes) {
      html += '<clipPath id="' + id + '"><rect x="' + (x + 4) + '" y="' + (y + 18) + '" width="' + (w - 8) + '" height="' + (h - 22) + '"/></clipPath>';
      html += '<rect class="inset-box" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="8"/>';
      html += '<text x="' + (x + 8) + '" y="' + (y + 14) + '" font-size="10" font-weight="700" fill="#13294B">' + title + '</text>';
      var proj = projectFactory(lon0, lat0, lon1, lat1, x + 6, y + 20, x + w - 6, y + h - 6);
      html += '<g clip-path="url(#' + id + ')">';
      GEO.features.forEach(function (f) {
        if (codes.indexOf(f.properties.code) < 0) return;
        var r = byCode[f.properties.code];
        html += '<path class="region" data-code="' + f.properties.code + '" d="' + geomPath(f.geometry, proj) +
          '" fill="' + BLOC_COLORS[r.bloc] + '"></path>';
      });
      html += '</g>';
    }

    inset('clipAzo', 784, 24, 104, 118, 'Azores PT2', -32.0, 36.6, -24.6, 40.1, ['PT2']);
    inset('clipMad', 896, 24, 104, 118, 'Madeira PT3', -17.55, 32.4, -16.5, 33.3, ['PT3']);
    inset('clipCan', 1008, 24, 96, 118, 'Canaries ES7', -18.4, 27.5, -13.3, 29.5, ['ES7']);
    html += '<rect class="inset-box region" data-code="FRY" x="784" y="152" width="320" height="48" rx="8"/>';
    html += '<text class="region" data-code="FRY" x="796" y="172" font-size="12" font-weight="700" fill="#13294B">FRY · French outermost regions</text>';
    html += '<text class="region" data-code="FRY" x="796" y="188" font-size="10" fill="#13294B">Click to inspect · overseas EU NUTS-1</text>';
    inset('clipAsia', 784, 210, 320, 250, 'Asian Russia · ER09 ER10 ER11', 58, 48, 192, 79, ['RU-ER09', 'RU-ER10', 'RU-ER11']);

    [['AD0', 1.52, 42.51], ['MC0', 7.42, 43.74], ['SM0', 12.46, 43.94], ['VA0', 12.45, 41.90], ['LI0', 9.55, 47.16]].forEach(function (m) {
      var p = main(m[1], m[2]);
      html += '<circle class="region" data-code="' + m[0] + '" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) +
        '" r="4.2" fill="' + BLOC_COLORS.Microstates + '" stroke="#FFFDF9" stroke-width="0.8"></circle>';
    });
    html += '<text x="784" y="478" font-size="11" fill="#5A6678">Asian Russia is shown in the inset and labeled separately.</text>';
    svg.innerHTML = html;

    svg.addEventListener('mousemove', function (e) {
      var el = e.target.closest('.region');
      if (!el) { hideTip(); return; }
      showTip(e, tipHtml(el.getAttribute('data-code')));
    });
    svg.addEventListener('mouseleave', hideTip);
    svg.addEventListener('click', function (e) {
      var el = e.target.closest('.region');
      if (el) selectCode(el.getAttribute('data-code'));
    });
  }

  function renderLegend() {
    var el = $('mapLegend');
    el.innerHTML = Object.keys(BLOC_COLORS).map(function (b) {
      return '<span class="leg-item"><span class="leg-dot" style="background:' + BLOC_COLORS[b] + '"></span>' + b + '</span>';
    }).join('') + '<span class="leg-item"><span class="leg-dot" style="background:#C59B27;border:1px solid #0B1A32"></span>DN0 Danubia</span>';
  }

  function renderDirectory() {
    var q = ($('tableSearch').value || '').trim().toLowerCase();
    var rows = DATA.constituencies.slice().sort(function (a, b) {
      return a.country.localeCompare(b.country) || a.code.localeCompare(b.code);
    }).filter(function (r) {
      if (!q) return true;
      return (r.code + ' ' + r.name + ' ' + r.country + ' ' + r.bloc).toLowerCase().indexOf(q) >= 0;
    });
    $('dirBody').innerHTML = rows.map(function (r) {
      return '<tr class="pick" data-code="' + r.code + '"><td>' + r.code + '</td><td>' + r.name + '</td><td>' +
        r.country + '</td><td>' + r.bloc + '</td><td>' + fmt(r.population) + '</td><td>' + r.senate +
        '</td><td>' + r.house + '</td><td>' + r.total_seats + '</td></tr>';
    }).join('');
  }

  var votes = {};
  var simMode = 'simple';
  function euRows() {
    return DATA.constituencies.filter(function (r) { return r.voting === 'full'; });
  }
  function renderSim() {
    var reqB = simMode === 'simple' ? 47 : 62;
    var reqS = simMode === 'simple' ? 14 : 19;
    var countries = {};
    euRows().forEach(function (r) {
      if (!countries[r.country_code]) countries[r.country_code] = { name: r.country, benches: [] };
      countries[r.country_code].benches.push(r.code);
    });
    var yeaB = 0, yeaS = 0, html = '';
    Object.keys(countries).sort().forEach(function (cc) {
      var c = countries[cc];
      var cy = 0, cn = 0;
      c.benches.forEach(function (code) {
        if (votes[code] === 'yea') { cy++; yeaB++; }
        else if (votes[code] === 'nay') cn++;
      });
      var stateYea = cy > c.benches.length / 2;
      if (stateYea) yeaS++;
      var stateClass = stateYea ? 'yea' : (cn > c.benches.length / 2 ? 'nay' : 'tie');
      var stateLabel = stateYea ? 'STATE YEA' : (cn > c.benches.length / 2 ? 'STATE NAY' : 'NO MAJ');
      html += '<div class="c-card"><div class="c-head" data-cvote="' + cc + '"><span class="c-name">' +
        c.name + ' (' + c.benches.length + ')</span><span class="c-state-pill ' + stateClass + '">' +
        stateLabel + '</span></div><div class="b-pills">' + c.benches.map(function (code) {
          return '<button class="b-pill ' + votes[code] + '" data-bvote="' + code + '">' + code + '</button>';
        }).join('') + '</div></div>';
    });
    $('simCountryGrid').innerHTML = html;
    var passB = yeaB >= reqB, passS = yeaS >= reqS, pass = passB && passS;
    $('benchCountLbl').textContent = yeaB + ' / 92 (need ' + reqB + ')';
    $('stateCountLbl').textContent = yeaS + ' / 27 (need ' + reqS + ')';
    $('benchFill').style.width = (yeaB / 92 * 100).toFixed(1) + '%';
    $('benchFill').className = 'bar-fill ' + (passB ? 'pass' : 'fail');
    $('benchMark').style.left = (reqB / 92 * 100).toFixed(1) + '%';
    $('stateFill').style.width = (yeaS / 27 * 100).toFixed(1) + '%';
    $('stateFill').className = 'bar-fill ' + (passS ? 'pass' : 'fail');
    $('stateMark').style.left = (reqS / 27 * 100).toFixed(1) + '%';
    $('simVerdict').className = 'verdict ' + (pass ? 'pass' : 'fail');
    $('simVerdict').textContent = pass ? 'ENACTED (DOUBLE LOCK)' : (!passB && !passS ? 'FAILS BOTH LOCKS' : (!passB ? 'FAILS BENCH LOCK' : 'FAILS STATE LOCK'));
  }

  function bind() {
    $('mapSearch').addEventListener('input', applyFilter);
    $('tableSearch').addEventListener('input', renderDirectory);
    document.querySelectorAll('[data-bloc]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeBloc = btn.getAttribute('data-bloc');
        document.querySelectorAll('[data-bloc]').forEach(function (x) { x.classList.toggle('active', x === btn); });
        applyFilter();
      });
    });
    $('dirBody').addEventListener('click', function (e) {
      var tr = e.target.closest('[data-code]');
      if (tr) {
        selectCode(tr.getAttribute('data-code'));
        location.hash = '#map';
      }
    });
    $('simCountryGrid').addEventListener('click', function (e) {
      var b = e.target.closest('[data-bvote]');
      if (b) {
        var code = b.getAttribute('data-bvote');
        votes[code] = votes[code] === 'yea' ? 'nay' : (votes[code] === 'nay' ? 'abs' : 'yea');
        renderSim();
        return;
      }
      var c = e.target.closest('[data-cvote]');
      if (c) {
        var cc = c.getAttribute('data-cvote');
        var codes = euRows().filter(function (r) { return r.country_code === cc; }).map(function (r) { return r.code; });
        var allYea = codes.every(function (code) { return votes[code] === 'yea'; });
        codes.forEach(function (code) { votes[code] = allYea ? 'nay' : 'yea'; });
        renderSim();
      }
    });
    $('modeSimple').addEventListener('click', function () {
      simMode = 'simple';
      $('modeSimple').classList.add('active');
      $('modeConst').classList.remove('active');
      renderSim();
    });
    $('modeConst').addEventListener('click', function () {
      simMode = 'const';
      $('modeConst').classList.add('active');
      $('modeSimple').classList.remove('active');
      renderSim();
    });
    $('simAllYea').addEventListener('click', function () {
      euRows().forEach(function (r) { votes[r.code] = 'yea'; });
      renderSim();
    });
    $('simReset').addEventListener('click', function () {
      euRows().forEach(function (r) { votes[r.code] = 'abs'; });
      renderSim();
    });
  }

  Promise.all([
    fetch('constituencies.json').then(function (r) { if (!r.ok) throw new Error('constituencies.json'); return r.json(); }),
    fetch('europe-nuts1.geojson').then(function (r) { if (!r.ok) throw new Error('europe-nuts1.geojson'); return r.json(); })
  ]).then(function (pair) {
    DATA = pair[0];
    GEO = pair[1];
    BLOC_COLORS = DATA.bloc_colors;
    DATA.constituencies.forEach(function (r) { byCode[r.code] = r; });
    $('statCountries').textContent = DATA.totals.countries;
    $('statUnits').textContent = DATA.totals.constituencies;
    $('statSenate').textContent = fmt(DATA.totals.senate);
    $('statHouse').textContent = fmt(DATA.totals.house);
    $('statTotal').textContent = fmt(DATA.totals.total_seats);
    euRows().forEach(function (r) { votes[r.code] = 'abs'; });
    drawMap();
    renderLegend();
    renderDirectory();
    bind();
    selectCode('DN0');
    renderSim();
  }).catch(function (err) {
    $('detailPanel').innerHTML = '<div class="detail-title">Map data could not be loaded</div><p class="note">' + err.message + '</p>';
  });
})();
