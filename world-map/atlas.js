/* Raised tabletop 3D atlas. Coarse relief mesh, capped pixel ratio, no /vr/ scenes. */
(function () {
  'use strict';

  var LAND = [
    [[-168,66],[-140,70],[-105,73],[-80,73],[-62,60],[-56,52],[-66,45],[-70,42],[-74,40],[-76,35],[-81,25],[-81,31],[-90,29],[-97,26],[-97,22],[-105,22],[-110,24],[-117,32],[-124,40],[-124,48],[-130,54],[-153,58],[-166,60]],
    [[-81,12],[-77,8],[-79,2],[-75,-5],[-70,-18],[-71,-30],[-73,-42],[-68,-55],[-65,-55],[-68,-46],[-62,-40],[-48,-28],[-35,-8],[-35,-5],[-50,0],[-60,5],[-67,10],[-77,8]],
    [[-10,36],[-9,42],[-8,43],[-2,43],[3,42],[3,39],[-5,36]],
    [[-5,50],[-6,55],[-5,58],[-2,57],[1,51],[-5,50]],
    [[5,58],[5,62],[10,64],[12,66],[16,69],[25,71],[28,70],[24,65],[22,60],[18,59],[12,56],[8,57]],
    [[-10,36],[10,37],[25,32],[32,31],[43,12],[51,12],[43,0],[40,-10],[35,-20],[32,-26],[28,-33],[20,-35],[18,-34],[12,-16],[9,-1],[9,4],[4,6],[-5,5],[-16,12],[-17,21],[-16,28],[-10,32]],
    [[28,41],[36,36],[44,40],[48,30],[56,27],[60,25],[68,24],[72,21],[77,8],[80,10],[80,16],[88,22],[92,21],[98,8],[104,1],[109,7],[109,14],[105,20],[109,21],[120,22],[122,30],[122,38],[128,35],[130,42],[135,35],[140,36],[142,43],[145,44],[142,50],[140,54],[135,55],[142,59],[160,60],[170,66],[180,66],[180,70],[140,72],[100,76],[70,73],[60,70],[50,70],[40,66],[30,60],[28,46],[28,41]],
    [[113,-22],[114,-34],[120,-34],[129,-32],[136,-35],[140,-38],[146,-39],[150,-37],[153,-28],[153,-25],[145,-15],[142,-11],[136,-12],[130,-12],[125,-14],[114,-22]],
    [[-45,60],[-52,65],[-55,70],[-40,76],[-22,70],[-30,65],[-45,60]],
    [[-24,65],[-14,66],[-13,64],[-22,63],[-24,65]],
    [[130,31],[132,34],[136,35],[140,36],[142,40],[145,43],[141,45],[140,41],[136,35],[132,33],[130,31]]
  ];
  var RIDGES = [
    { lat: 46.4, lon: 10.2, r: 3.6, h: 3.2 },
    { lat: 42.6, lon: 0.6, r: 3.2, h: 2.4 },
    { lat: 61.2, lon: 8.4, r: 4.2, h: 2.3 },
    { lat: 45.8, lon: 24.8, r: 3.4, h: 2.2 },
    { lat: 28.2, lon: 84.0, r: 7.5, h: 3.2 },
    { lat: 39.5, lon: -106.0, r: 8.0, h: 2.5 },
    { lat: -18.0, lon: -68.5, r: 10.0, h: 2.8 },
    { lat: 36.5, lon: 138.2, r: 2.6, h: 1.5 }
  ];
  var LABEL_IDS = ['danubia', 'albion', 'roma', 'dc', 'fowling', 'nordia', 'tristate', 'constantinople'];

  function webglOk() {
    try {
      var c = document.createElement('canvas');
      return !!(c.getContext('webgl') || c.getContext('experimental-webgl'));
    } catch (e) { return false; }
  }

  function project(lat, lon) {
    return { x: lon * 0.42, z: -lat * 0.42 };
  }

  function inRing(lat, lon, ring) {
    var inside = false;
    for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      var yi = ring[i][1], yj = ring[j][1], xi = ring[i][0], xj = ring[j][0];
      var hit = ((yi > lat) !== (yj > lat)) && (lon < (xj - xi) * (lat - yi) / ((yj - yi) || 1e-9) + xi);
      if (hit) inside = !inside;
    }
    return inside;
  }

  function onLand(lat, lon) {
    for (var i = 0; i < LAND.length; i++) if (inRing(lat, lon, LAND[i])) return true;
    return false;
  }

  function relief(lat, lon) {
    var h = 1.35;
    for (var i = 0; i < RIDGES.length; i++) {
      var ridge = RIDGES[i];
      var d = Math.hypot(lat - ridge.lat, lon - ridge.lon);
      if (d < ridge.r) h += ridge.h * (1 - d / ridge.r);
    }
    return h;
  }

  function start(THREE) {
    var host = document.getElementById('atlas');
    var labelHost = document.getElementById('atlasLabels');
    var places = window.JF_WORLD_PLACES || [];
    var phone = Math.min(innerWidth, innerHeight) < 820;
    var renderer = new THREE.WebGLRenderer({ antialias: !phone, alpha: false, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, phone ? 1.2 : 1.5));
    renderer.setClearColor(0xd9e4ee, 1);
    host.appendChild(renderer.domElement);

    var scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xd9e4ee, 90, 220);
    var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 420);
    var target = new THREE.Vector3();
    var yaw = 0.12, pitch = 1.08, dist = 78;
    var selectedId = null;
    var markers = [];
    var labels = [];
    var running = true;
    var fly = null;
    var userMoved = false;

    var tableW = 156, tableD = 78;
    var base = new THREE.Mesh(
      new THREE.BoxGeometry(tableW + 6, 3.4, tableD + 6),
      new THREE.MeshLambertMaterial({ color: 0x13294B })
    );
    base.position.y = -2.1;
    scene.add(base);
    var rimMat = new THREE.MeshLambertMaterial({ color: 0xC59B27 });
    [[tableW + 2.4, 0.7, 1.3, 0, (tableD + 2.4) / 2], [tableW + 2.4, 0.7, 1.3, 0, -(tableD + 2.4) / 2], [1.3, 0.7, tableD + 2.4, (tableW + 2.4) / 2, 0], [1.3, 0.7, tableD + 2.4, -(tableW + 2.4) / 2, 0]].forEach(function (part) {
      var edge = new THREE.Mesh(new THREE.BoxGeometry(part[0], part[1], part[2]), rimMat);
      edge.position.set(part[3], -0.05, part[4]);
      scene.add(edge);
    });

    var cols = phone ? 140 : 168;
    var rows = phone ? 72 : 86;
    var geo = new THREE.PlaneGeometry(tableW, tableD, cols, rows);
    geo.rotateX(-Math.PI / 2);
    var pos = geo.attributes.position;
    var colors = new Float32Array(pos.count * 3);
    var water = new THREE.Color(0x1d6f96);
    var shallow = new THREE.Color(0x3d97b0);
    var lowland = new THREE.Color(0x4f8a3e);
    var highland = new THREE.Color(0x8aa35a);
    var peak = new THREE.Color(0xd9c89a);
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i), z = pos.getZ(i);
      var lon = x / 0.42, lat = -z / 0.42;
      var land = onLand(lat, lon);
      var y = land ? relief(lat, lon) : 0.18;
      pos.setY(i, y);
      var col = land ? (y > 3.4 ? peak : y > 2.3 ? highland : lowland) : (Math.abs(lat) < 18 ? shallow : water);
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
    var smooth = new Float32Array(pos.count);
    for (var s = 0; s < pos.count; s++) smooth[s] = pos.getY(s);
    for (var r = 1; r < rows; r++) {
      for (var c = 1; c < cols; c++) {
        var idx = r * (cols + 1) + c;
        smooth[idx] = (pos.getY(idx) * 2 + pos.getY(idx - 1) + pos.getY(idx + 1) + pos.getY(idx - (cols + 1)) + pos.getY(idx + (cols + 1))) / 6;
      }
    }
    for (var n = 0; n < pos.count; n++) pos.setY(n, smooth[n]);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    scene.add(new THREE.Mesh(geo, new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 8 })));

    scene.add(new THREE.HemisphereLight(0xfff7ea, 0x6f8aa0, 1.08));
    var sun = new THREE.DirectionalLight(0xfff1d2, 0.78);
    sun.position.set(28, 46, 18);
    scene.add(sun);

    var stemGeo = new THREE.CylinderGeometry(0.18, 0.28, 2.6, 7);
    var headGeo = new THREE.SphereGeometry(0.78, 10, 8);
    var tipGeo = new THREE.ConeGeometry(0.42, 1.15, 8);
    places.forEach(function (place) {
      var g = new THREE.Group();
      var p = project(place.lat, place.lon);
      var ground = onLand(place.lat, place.lon) ? relief(place.lat, place.lon) : 0.2;
      g.position.set(p.x, ground, p.z);
      var gold = place.kind === 'landmark' ? 0xd9b03c : 0xC59B27;
      var stem = new THREE.Mesh(stemGeo, new THREE.MeshLambertMaterial({ color: 0x13294B }));
      stem.position.y = 1.3;
      var head = new THREE.Mesh(headGeo, new THREE.MeshLambertMaterial({ color: gold }));
      head.position.y = 3.05;
      var tip = new THREE.Mesh(tipGeo, new THREE.MeshLambertMaterial({ color: gold }));
      tip.position.y = 0.55;
      tip.rotation.x = Math.PI;
      g.add(stem, head, tip);
      g.userData.place = place;
      g.userData.head = head;
      g.userData.tip = tip;
      g.userData.gold = gold;
      scene.add(g);
      markers.push(g);
      if (labelHost && (LABEL_IDS.indexOf(place.id) >= 0 || place.id === 'tristate')) {
        var el = document.createElement('span');
        el.className = 'atlas-label';
        el.textContent = place.name;
        labelHost.appendChild(el);
        labels.push({ el: el, marker: g, place: place });
      }
    });

    function resize() {
      var w = host.clientWidth || 1, h = host.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (!userMoved && !selectedId) frameHome();
    }
    function frameHome() {
      var a = project(36, -8);
      var b = project(59, 30);
      target.set((a.x + b.x) / 2 - 1.5, 1.4, (a.z + b.z) / 2 + 2);
      var spanX = Math.abs(b.x - a.x) + 6;
      var spanZ = Math.abs(b.z - a.z) + 4;
      var fitX = spanX / (2 * Math.tan(camera.fov * Math.PI / 360) * Math.max(camera.aspect, 0.55));
      var fitZ = spanZ / (2 * Math.tan(camera.fov * Math.PI / 360));
      dist = Math.max(42, Math.min(96, Math.max(fitX, fitZ) + 2));
      yaw = 0.12;
      pitch = 1.08;
    }
    function placeCamera() {
      camera.position.set(
        target.x + Math.sin(yaw) * Math.cos(pitch) * dist,
        target.y + Math.sin(pitch) * dist,
        target.z + Math.cos(yaw) * Math.cos(pitch) * dist
      );
      camera.lookAt(target);
    }
    function drawLabels() {
      if (!labelHost) return;
      var w = host.clientWidth, h = host.clientHeight;
      var placed = [];
      labels.forEach(function (item) {
        var show = item.place.id === selectedId || (!selectedId && LABEL_IDS.indexOf(item.place.id) >= 0);
        if (selectedId && item.place.id !== selectedId) {
          var near = Math.hypot(item.marker.position.x - target.x, item.marker.position.z - target.z) < 16;
          show = near;
        }
        if (!show) { item.el.hidden = true; return; }
        var v = item.marker.position.clone();
        v.y += 4.1;
        v.project(camera);
        var x = (v.x * 0.5 + 0.5) * w;
        var y = (-v.y * 0.5 + 0.5) * h;
        if (v.z > 1 || x < 8 || y < 8 || x > w - 58 || y > h - 8) { item.el.hidden = true; return; }
        var box = { l: x - 24, r: x + 24, t: y - 14, b: y + 2 };
        var hit = placed.some(function (p) { return !(box.r < p.l || box.l > p.r || box.b < p.t || box.t > p.b); });
        if (hit && item.place.id !== selectedId) { item.el.hidden = true; return; }
        placed.push(box);
        item.el.hidden = false;
        item.el.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(-50%, -100%)';
        item.el.classList.toggle('on', item.place.id === selectedId);
      });
    }
    function tick() {
      if (!running) return;
      if (fly) {
        var t = Math.min(1, (performance.now() - fly.t0) / fly.dur);
        var e = 1 - Math.pow(1 - t, 3);
        target.lerpVectors(fly.fromT, fly.toT, e);
        dist = fly.fromD + (fly.toD - fly.fromD) * e;
        if (t >= 1) fly = null;
      }
      placeCamera();
      renderer.render(scene, camera);
      drawLabels();
      requestAnimationFrame(tick);
    }
    function mark(id) {
      selectedId = id;
      markers.forEach(function (g) {
        var on = g.userData.place.id === id;
        var color = on ? 0x9E1B32 : g.userData.gold;
        g.userData.head.material.color.set(color);
        g.userData.tip.material.color.set(color);
        g.scale.setScalar(on ? 1.28 : 1);
      });
    }
    function flyTo(place, close) {
      var p = project(place.lat, place.lon);
      fly = {
        t0: performance.now(),
        dur: 680,
        fromT: target.clone(),
        toT: new THREE.Vector3(p.x, 1.4, p.z),
        fromD: dist,
        toD: close ? 34 : 42
      };
    }

    var ray = new THREE.Raycaster();
    var ndc = new THREE.Vector2();
    var down = null;
    renderer.domElement.addEventListener('pointerdown', function (e) { down = { x: e.clientX, y: e.clientY }; });
    renderer.domElement.addEventListener('pointerup', function (e) {
      if (!down) return;
      var moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      down = null;
      if (moved > 8) return;
      var rect = renderer.domElement.getBoundingClientRect();
      ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      ray.setFromCamera(ndc, camera);
      var hits = ray.intersectObjects(markers, true);
      if (!hits.length) return;
      var obj = hits[0].object;
      while (obj && !obj.userData.place) obj = obj.parent;
      if (obj && window.JF_openPlace) window.JF_openPlace(obj.userData.place);
    });

    var drag = null;
    renderer.domElement.addEventListener('pointerdown', function (e) {
      drag = { x: e.clientX, y: e.clientY, yaw: yaw, pitch: pitch };
      renderer.domElement.setPointerCapture(e.pointerId);
    });
    renderer.domElement.addEventListener('pointermove', function (e) {
      if (!drag) return;
      userMoved = true;
      fly = null;
      yaw = drag.yaw - (e.clientX - drag.x) * 0.008;
      pitch = Math.max(0.42, Math.min(1.22, drag.pitch + (e.clientY - drag.y) * 0.006));
    });
    renderer.domElement.addEventListener('pointerup', function () { drag = null; });
    renderer.domElement.addEventListener('wheel', function (e) {
      e.preventDefault();
      userMoved = true;
      fly = null;
      dist = Math.max(24, Math.min(160, dist + (e.deltaY > 0 ? 6 : -6)));
    }, { passive: false });

    window.JF_ATLAS = {
      active: function () { return running && host.style.display !== 'none'; },
      zoom: function (dir) { userMoved = true; fly = null; dist = Math.max(24, Math.min(160, dist - dir * 10)); },
      turn: function (dir) { userMoved = true; yaw += dir * 0.28; },
      tilt: function (dir) { userMoved = true; pitch = Math.max(0.42, Math.min(1.22, pitch + dir * 0.12)); },
      recenter: function (place) {
        userMoved = false;
        if (place) {
          mark(place.id);
          flyTo(place, true);
        } else {
          selectedId = null;
          mark(null);
          frameHome();
        }
      },
      focus: function (place) {
        userMoved = true;
        mark(place.id);
        flyTo(place, true);
        setTimeout(resize, 40);
      },
      show: function (on) {
        host.style.display = on ? 'block' : 'none';
        if (labelHost) labelHost.style.display = on ? 'block' : 'none';
        running = on;
        if (on) { resize(); tick(); }
      },
      resize: resize
    };

    addEventListener('resize', resize);
    frameHome();
    resize();
    tick();
  }

  window.JF_startAtlas = function () {
    if (!webglOk()) return false;
    import('/vr/lib/three.module.min.js').then(function (THREE) { start(THREE); }).catch(function () {
      if (window.JF_ensureFlatMap) window.JF_ensureFlatMap();
      document.getElementById('atlas').style.display = 'none';
      document.getElementById('map').style.display = 'block';
    });
    return true;
  };
})();
