/* Speed pass (staging): fixes the lag and the freezes without changing what you see.
   1. Shader warm-up: profiling showed the freezes when you teleport or walk into a new area are the GPU compiling shaders for things
      you have not seen yet (4-8 s stalls in the test browser). Once the world is ready, every material in the scene, hidden rooms
      included, is compiled in the background (KHR_parallel_shader_compile where the browser has it), and again whenever a room adds new materials.
   2. Tiny-detail culling: props smaller than about a pixel on screen (far chairs, rails, labels) are skipped by the renderer,
      which cuts draw calls a lot from far viewpoints and costs nothing up close.
   3. Readback canvases: 2D canvases are made CPU-side (willReadFrequently) so the many photo masks and normal maps built from
      images (grass, shore, palace hill, bank reliefs) do not stall on a GPU readback.
   4. Cache: a staging service worker keeps versioned files (?v=...) on the device, so a second visit does not re-download ~40 MB.
   Switches: ?perf=0 turns all of this off; ?nowarm=1, ?nocull=1, ?gpucanvas=1, ?nosw=1 turn off one part. */
(function () {
  const Q = location.search;
  if (/[?&]perf=0/.test(Q)) { window.FP_PERF = {off: true}; return; }
  const QUEST = /OculusBrowser|Quest/i.test(navigator.userAgent) || /[?&]quest=1/.test(Q);
  const P = window.FP_PERF = {warmed: 0, warmRuns: 0, culled: 0, quest: QUEST};

  /* 3. CPU-side 2D canvases (must run before the world scripts make their canvases) */
  if (!/[?&]gpucanvas=1/.test(Q) && window.HTMLCanvasElement) {
    const gc = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, opts) {
      if (type === '2d' && (opts == null || (typeof opts === 'object' && !('willReadFrequently' in opts)))) opts = Object.assign({willReadFrequently: true}, opts || {});
      return gc.call(this, type, opts);
    };
  }

  /* 2. tiny-detail culling, done inside three.js frustum culling so it also skips their shadow casting */
  if (!/[?&]nocull=1/.test(Q) && window.THREE && THREE.Frustum) {
    const MIN = QUEST ? 0.0022 : 0.0012;   // bounding radius / distance; ~1 px on a 1000 px tall view at 80 deg FOV (desktop)
    const cam = new THREE.Vector3(), sph = new THREE.Sphere(); let have = false;
    P.camPos = cam;
    const orig = THREE.Frustum.prototype.intersectsObject;
    THREE.Frustum.prototype.intersectsObject = function (o) {
      if (!orig.call(this, o)) return false;
      if (!have || o.isInstancedMesh || o.isSkinnedMesh || o.isPoints || o.userData.noCull) return true;
      const g = o.geometry; if (!g) return true; if (!g.boundingSphere) g.computeBoundingSphere();
      sph.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
      const d = sph.center.distanceTo(cam); if (d < 40 || sph.radius > d * MIN) return true;
      P.culled++; return false;
    };
    const hook = () => { const sc = document.querySelector('a-scene'); if (!sc || !sc.object3D) return setTimeout(hook, 200);
      const s = sc.object3D, prev = s.onBeforeRender;
      s.onBeforeRender = function (r, sce, camera) { if (camera && camera.matrixWorld) { cam.setFromMatrixPosition(camera.matrixWorld); have = true; } P.culledLast = P.culled; P.culled = 0; if (prev) return prev.apply(this, arguments); }; };
    hook();
  }

  /* 1. shader warm-up */
  if (!/[?&]nowarm=1/.test(Q)) {
    let lastN = -1, busy = false, lastT = -1e9;
    const count = s => { const m = new Set(); s.traverse(o => { if (o.material) [].concat(o.material).forEach(x => m.add(x)); }); return m.size; };
    const warm = () => {
      const sc = document.querySelector('a-scene'); if (!window.W3D_READY || !sc || !sc.renderer || !sc.camera || busy) return;
      if (performance.now() - lastT < 10000) return;   // at most one pass per 10 s
      const r = sc.renderer, n = count(sc.object3D); if (n <= lastN) return; lastN = n; lastT = performance.now();
      const ext = r.extensions && r.extensions.get && r.extensions.get('KHR_parallel_shader_compile');
      const t0 = performance.now();
      if (!ext || !r.compileAsync) {   // no parallel-compile extension: still hand every shader to the GPU process now (the page does not
        r.compile(sc.object3D, sc.camera); P.warmRuns++; P.warmed = n; P.warmMs = Math.round(performance.now() - t0); return; }   // wait), so it is done before you get there
      busy = true;
      r.compileAsync(sc.object3D, sc.camera).then(() => { busy = false; P.warmRuns++; P.warmed = n; P.warmMs = Math.round(performance.now() - t0); }, () => { busy = false; });
    };
    const loop = () => { try { warm(); } catch (e) { console.warn('perf warm', e); } setTimeout(loop, 4000); };
    setTimeout(loop, 3000);
  }

  /* 4. staging cache (service worker scoped to /art/vr-staging/, controls this page's fetches) */
  if ('serviceWorker' in navigator && /^\/art\/vr-staging\//.test(location.pathname)) {
    if (/[?&]nosw=1/.test(Q)) navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(x => /\/art\/vr-staging\//.test(x.scope) && x.unregister()));
    else addEventListener('load', () => navigator.serviceWorker.register('/art/vr-staging/sw.js?v=1', {scope: '/art/vr-staging/'}).catch(() => {}));
  }
})();
