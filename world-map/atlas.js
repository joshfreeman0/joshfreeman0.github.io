/* Light tabletop 3D atlas. Low-poly land, capped pixel ratio, no /vr/ scenes. */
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
    [[-45,60],[-52,65],[-55,70],[-40,76],[-22,70],[-30,65],[-45,60]]
  ];

  function webglOk() {
    try {
      var c = document.createElement('canvas');
      return !!(c.getContext('webgl') || c.getContext('experimental-webgl'));
    } catch (e) { return false; }
  }

  function project(lat, lon) {
    return { x: lon * 0.42, z: -lat * 0.42 };
  }

  function start(THREE) {
    var host = document.getElementById('atlas');
    var places = window.JF_WORLD_PLACES || [];
    var phone = Math.min(innerWidth, innerHeight) < 820;
    var renderer = new THREE.WebGLRenderer({ antialias: !phone, alpha: false, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, phone ? 1.15 : 1.5));
    renderer.setClearColor(0xe7eef4, 1);
    host.appendChild(renderer.domElement);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
    var target = new THREE.Vector3(8, 0, -18);
    var yaw = 0.35, pitch = 0.98, dist = 168;
    var selectedId = null;
    var markers = [];
    var running = true;

    var slab = new THREE.Mesh(
      new THREE.BoxGeometry(168, 3.2, 78),
      new THREE.MeshLambertMaterial({ color: 0x13294B })
    );
    slab.position.y = -1.7;
    scene.add(slab);

    var ocean = new THREE.Mesh(
      new THREE.PlaneGeometry(164, 74),
      new THREE.MeshLambertMaterial({ color: 0x8fb7c9 })
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = 0.02;
    scene.add(ocean);

    var landMat = new THREE.MeshLambertMaterial({ color: 0xe4d3a8 });
    var landEdge = new THREE.MeshLambertMaterial({ color: 0xcbb98a });
    LAND.forEach(function (ring) {
      var shape = new THREE.Shape();
      ring.forEach(function (pt, i) {
        var p = project(pt[1], pt[0]);
        if (i === 0) shape.moveTo(p.x, -p.z);
        else shape.lineTo(p.x, -p.z);
      });
      var geo = new THREE.ExtrudeGeometry(shape, { depth: 0.7, bevelEnabled: false });
      var mesh = new THREE.Mesh(geo, [landMat, landEdge]);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.04;
      scene.add(mesh);
    });

    scene.add(new THREE.HemisphereLight(0xfff6e4, 0x8aa0b4, 1.05));
    var sun = new THREE.DirectionalLight(0xfff1d2, 0.7);
    sun.position.set(30, 50, 20);
    scene.add(sun);

    var pinGeo = new THREE.CylinderGeometry(0.32, 0.42, 1.5, 6);
    var tipGeo = new THREE.SphereGeometry(0.52, 8, 6);
    places.forEach(function (place) {
      var g = new THREE.Group();
      var p = project(place.lat, place.lon);
      g.position.set(p.x, 0.8, p.z);
      var color = place.kind === 'landmark' ? 0xd9822b : 0xC59B27;
      var stem = new THREE.Mesh(pinGeo, new THREE.MeshLambertMaterial({ color: 0x13294B }));
      stem.position.y = 0.75;
      var tip = new THREE.Mesh(tipGeo, new THREE.MeshLambertMaterial({ color: color }));
      tip.position.y = 1.7;
      g.add(stem, tip);
      g.userData.place = place;
      scene.add(g);
      markers.push(g);
    });

    function resize() {
      var w = host.clientWidth || 1, h = host.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    function placeCamera() {
      camera.position.set(
        target.x + Math.sin(yaw) * Math.cos(pitch) * dist,
        target.y + Math.sin(pitch) * dist,
        target.z + Math.cos(yaw) * Math.cos(pitch) * dist
      );
      camera.lookAt(target);
    }
    function tick() {
      if (!running) return;
      placeCamera();
      renderer.render(scene, camera);
      requestAnimationFrame(tick);
    }
    function mark(id) {
      selectedId = id;
      markers.forEach(function (g) {
        var on = g.userData.place.id === id;
        g.children[1].material.color.set(on ? 0x9E1B32 : (g.userData.place.kind === 'landmark' ? 0xd9822b : 0xC59B27));
        g.scale.setScalar(on ? 1.25 : 1);
      });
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
      yaw = drag.yaw - (e.clientX - drag.x) * 0.008;
      pitch = Math.max(0.35, Math.min(1.25, drag.pitch + (e.clientY - drag.y) * 0.006));
    });
    renderer.domElement.addEventListener('pointerup', function () { drag = null; });
    renderer.domElement.addEventListener('wheel', function (e) {
      e.preventDefault();
      dist = Math.max(36, Math.min(220, dist + (e.deltaY > 0 ? 8 : -8)));
    }, { passive: false });

    window.JF_ATLAS = {
      active: function () { return running && host.style.display !== 'none'; },
      zoom: function (dir) { dist = Math.max(36, Math.min(220, dist - dir * 14)); },
      turn: function (dir) { yaw += dir * 0.28; },
      tilt: function (dir) { pitch = Math.max(0.35, Math.min(1.25, pitch + dir * 0.12)); },
      recenter: function (place) {
        yaw = 0.35; pitch = 0.98; dist = place ? 72 : 168;
        if (place) {
          var p = project(place.lat, place.lon);
          target.set(p.x, 0, p.z);
        } else target.set(8, 0, -18);
      },
      focus: function (place) {
        mark(place.id);
        var p = project(place.lat, place.lon);
        target.set(p.x, 0, p.z + (phone ? 22 : 6));
        dist = Math.min(dist, 78);
      },
      show: function (on) {
        host.style.display = on ? 'block' : 'none';
        running = on;
        if (on) { resize(); tick(); }
      },
      resize: resize
    };

    addEventListener('resize', resize);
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
