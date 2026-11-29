/* Palais de l'Étang du Roi - boot: runs every registered part after the world is up, then culling and the Go-to menu. Load LAST. Staging only. */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {}, P = window.FP_PALAIS; if (!P || !P.runAll) return;
  if (QS_off()) return;
  function QS_off() { return /[?&]palais=0\b/.test(location.search); }
  const cam = () => { const c = document.querySelector('a-scene'); return c && c.camera ? c.camera : null; };
  const v = {x: 0, z: 0};
  /* far culling + interior culling: details hide past 950 m, interiors only exist while you are in / right at the palace */
  P.cullTick = function () {
    const c = cam(); if (!c || !P.ready) return; const e = c.matrixWorld.elements, x = e[12], y = e[13], z = e[14];
    P.lods.forEach(l => { const d = Math.hypot(x - l.cx, z - l.cz); const vis = d < l.far; if (l.obj.visible !== vis) l.obj.visible = vis; });
    const inb = x > P.X(135) && x < P.X(-30) && z > P.Z(-145) && z < P.Z(145); P.camInside = inb;
    (P.interiors || []).forEach(g => { const want = inb || (g.userData.near && Math.hypot(x - g.userData.near.x, z - g.userData.near.z) < g.userData.near.r); if (g.visible !== !!want) g.visible = !!want; });
    const inEstate = P.inPoly(x, z) || (P.inYard && P.inYard(x, z)); if (inEstate !== !!P._grassOff) { P._grassOff = inEstate; W3D.grassOff = inEstate; }
    if (P.onCull) P.onCull(x, y, z);
  };
  setInterval(() => { try { P.cullTick(); } catch (e) {} }, 400);
  /* menu: 2D Go-to pane + VR bar */
  function menus() {
    const go = ev => { if (ev) ev.preventDefault(); if (typeof window.goWorld === 'function') window.goWorld('palais'); else if (W3D.spots.palais) W3D.spots.palais(); };
    const pond = document.querySelector('#gs-pond .jf-body') || document.getElementById('go-far') || document.getElementById('ui');
    if (pond && !document.getElementById('palaislink')) { const b = document.createElement('button'); b.id = 'palaislink'; b.type = 'button'; b.textContent = "Palais de l'Étang du Roi (Raynham)"; b.style.cssText = 'background:#e8d9a8'; b.addEventListener('click', go); pond.appendChild(b);
      const home = () => { const body = document.querySelector('#gs-pond .jf-body'); if (body && b.parentNode !== body) body.appendChild(b); }; setTimeout(home, 800); setTimeout(home, 2500); }
    const bar = document.getElementById('vrbar');
    if (bar && !document.getElementById('jfv-palais')) { const p = document.createElement('a-plane'); p.id = 'jfv-palais'; p.className = 'btn'; p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#e8d9a8');
      const t = document.createElement('a-text'); t.setAttribute('value', "Palais de l'Étang du Roi"); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 1.9); t.setAttribute('position', '0 0 0.005'); p.appendChild(t); p.addEventListener('click', go); bar.appendChild(p); }
    // one button per spot in a small group under the palace entry
    if (pond && !document.getElementById('palais-spots')) { const d = document.createElement('div'); d.id = 'palais-spots'; d.className = 'grp'; d.innerHTML = '<span class="sec">Palais de l\'Étang du Roi</span>'; pond.appendChild(d);
      const add = () => { if (d.dataset.n === String(Object.keys(P.spotDefs).length)) return; d.dataset.n = String(Object.keys(P.spotDefs).length); d.querySelectorAll('button').forEach(b => b.remove());
        Object.values(P.spotDefs).forEach(sd => { const b = document.createElement('button'); b.type = 'button'; b.textContent = sd.menu || sd.label.replace(/^Palais de l'Étang du Roi:?\s*/, '') || sd.key; b.style.cssText = 'background:#f0e6c4'; b.addEventListener('click', ev => { ev.preventDefault(); if (typeof window.goWorld === 'function') window.goWorld(sd.key); else W3D.spots[sd.key](); }); d.appendChild(b); }); }; add(); setInterval(add, 3000); } }
  (function wait(n) {
    if (!(window.W3D_READY && W3D.root && W3D.terrainH && W3D.teleportTo && window.THREE)) { if (n < 4000) setTimeout(() => wait(n + 1), 200); return; }
    setTimeout(() => { Promise.resolve(window.FP_PRIV_WAIT).catch(() => false).then(() => P.runAll()).then(() => { const sp = (new URLSearchParams(location.search).get('spot') || '').toLowerCase(); if (!sp) return; for (const d of Object.values(P.spotDefs)) if (d.key === sp || (d.aliases || []).indexOf(sp) >= 0) { setTimeout(() => W3D.spots[d.key] && W3D.spots[d.key](), 400); break; } }).catch(e => console.error('palais run', e)); }, 600); menus(); setTimeout(menus, 3000); setTimeout(menus, 9000);
  })(0);
})();
