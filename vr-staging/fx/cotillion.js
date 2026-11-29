/* Fowling Pond Cotillion Weekend (staging only, Nov 28 2026). A wholesome Wed-Sat programme in the palaces, ballrooms, the hotel and the
   Egyptian temple, modelled loosely on the National Debutante Cotillion in Washington, D.C. No real people's names; plaques blank.
   Spots: cotillion (the schedule board at the palace entrance), cotillion-wed, -thu, -fri, -afterparty, -brunch, -masquerade.
   One schedule board in the palace forecourt + a small easel sign at each venue (canvas text on a plane, built once, lean).
   Nothing here is in a private zone (palais-famille, the compound and the old house stay owner only). */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const EV = [
    {key: 'cotillion-wed', day: 'Wednesday', time: '7:00 PM', name: 'All Academies Dinner', venue: "Château de Versailles - Hall of Mirrors", dress: 'Service dress / evening wear'},
    {key: 'cotillion-thu', day: 'Thursday', time: '6:00 PM', name: 'Thanksgiving Dinner', venue: "Palais de l'Étang du Roi - Vestibule d'honneur", dress: 'Black tie'},
    {key: 'cotillion-fri', day: 'Friday', time: '8:00 PM', name: 'The Debutante Ball', venue: "Palais de l'Étang du Roi - Bal des débutantes (la Rotonde)", dress: 'White gowns, white tie'},
    {key: 'cotillion-afterparty', day: 'Friday', time: '11:30 PM - dawn', name: 'Afterparty', venue: 'The Egyptian Temple', dress: 'Dancing, desserts and a sunrise breakfast'},
    {key: 'cotillion-brunch', day: 'Saturday', time: '10:30 AM', name: 'Brunch', venue: 'Debutante Hotel - lakeside terrace', dress: 'Garden party'},
    {key: 'cotillion-masquerade', day: 'Saturday', time: '8:00 PM', name: 'Masquerade Ball', venue: 'Château de Versailles - Salle de bal', dress: 'Masks and evening wear'}];
  const hud = m => { if (W3D.toast) W3D.toast(m, 4000); else if (window.JFVR && JFVR.hud) JFVR.hud(m); };
  const go = k => { if (typeof window.goWorld === 'function') window.goWorld(k); else if (W3D.spots && W3D.spots[k]) W3D.spots[k](); };
  window.FP_COTILLION = {events: EV, status: {}};

  /* ---------------- signs ---------------- */
  function canvasTex(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  function frameBg(g, w, h) { g.fillStyle = '#1b2f4d'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d6ad4a'; g.lineWidth = 14; g.strokeRect(14, 14, w - 28, h - 28); g.lineWidth = 3; g.strokeRect(36, 36, w - 72, h - 72); }
  function boardTex() { return canvasTex(1024, 1280, (g, w, h) => { frameBg(g, w, h); g.textAlign = 'center'; g.fillStyle = '#f3dc96'; g.font = 'bold 66px Georgia, serif'; g.fillText('Fowling Pond', w / 2, 130);
    g.font = 'bold 74px Georgia, serif'; g.fillText('Cotillion Weekend', w / 2, 215); g.fillStyle = '#e8e0cc'; g.font = 'italic 30px Georgia, serif'; g.fillText('Raynham, Massachusetts  ·  Wednesday to Saturday', w / 2, 268);
    g.strokeStyle = '#d6ad4a'; g.lineWidth = 2; g.beginPath(); g.moveTo(140, 300); g.lineTo(w - 140, 300); g.stroke(); let y = 350;
    EV.forEach(e => { g.textAlign = 'left'; g.fillStyle = '#d6ad4a'; g.font = 'bold 30px Georgia, serif'; g.fillText(e.day.toUpperCase() + '  ·  ' + e.time, 90, y);
      g.fillStyle = '#ffffff'; g.font = 'bold 44px Georgia, serif'; g.fillText(e.name, 90, y + 50); g.fillStyle = '#d9d2c0'; g.font = '28px Georgia, serif'; g.fillText(e.venue, 90, y + 88); g.font = 'italic 24px Georgia, serif'; g.fillStyle = '#a9b4c4'; g.fillText(e.dress, 90, y + 120); y += 138; });
    g.textAlign = 'center'; g.fillStyle = '#e8e0cc'; g.font = 'italic 26px Georgia, serif'; g.fillText('Go to > Cotillion Weekend for every venue', w / 2, h - 60); }); }
  function signTex(e) { return canvasTex(512, 640, (g, w, h) => { frameBg(g, w, h); g.textAlign = 'center'; g.fillStyle = '#f3dc96'; g.font = 'bold 30px Georgia, serif'; g.fillText('FOWLING POND COTILLION', w / 2, 95);
    g.fillStyle = '#d6ad4a'; g.font = 'bold 34px Georgia, serif'; g.fillText(e.day + '  ·  ' + e.time, w / 2, 190); g.fillStyle = '#ffffff'; g.font = 'bold 46px Georgia, serif';
    const words = e.name.split(' '), lines = []; let cur = ''; words.forEach(wd => { if ((cur + ' ' + wd).trim().length > 16) { lines.push(cur.trim()); cur = wd; } else cur += ' ' + wd; }); lines.push(cur.trim()); lines.forEach((l, i) => g.fillText(l, w / 2, 270 + i * 56));
    g.fillStyle = '#d9d2c0'; g.font = '24px Georgia, serif'; const vs = e.venue.split(' - '); vs.forEach((l, i) => g.fillText(l, w / 2, 420 + i * 34)); g.fillStyle = '#a9b4c4'; g.font = 'italic 22px Georgia, serif'; g.fillText(e.dress, w / 2, 520); }); }
  function sign(tex, w, h, postH) {   // board on two gilt posts; faces +z
    const g = new THREE.Group(), gold = new THREE.MeshLambertMaterial({color: 0xd6ad4a, emissive: 0x4a3606});
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: tex})); face.position.set(0, postH + h / 2, 0.04); g.add(face);
    const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, h + 0.16, 0.06), gold); back.position.set(0, postH + h / 2, 0); g.add(back);
    for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, postH + h * 0.5, 0.1), gold); p.position.set(sx * (w / 2 - 0.15), (postH + h * 0.5) / 2, -0.06); g.add(p); }
    g.name = 'cotillion-sign'; return g; }
  const E = k => EV.find(e => e.key === k);
  const gy = (x, z) => { const t = W3D.terrainH ? W3D.terrainH(x, z) : 0; return W3D.groundAt ? W3D.groundAt(x, z, t + 8) : t; };   // floors/decks up to 8 m above the terrain (the hotel deck)
  const yawFace = (dx, dz) => Math.atan2(dx, dz);   // rotation.y so the sign's +z faces (dx, dz)

  /* ---------------- palace: board in the forecourt by the front doors, signs in the Vestibule and the Rotonde ---------------- */
  const P = window.FP_PALAIS;
  if (P && P.register) P.register('cotillion', 44, function () {
    const {X, Z, Y0} = P, F0 = 0.3;
    const bd = sign(boardTex(), 2.4, 3.0, 0.9); bd.name = 'cotillion-board'; const bx = X(64), bz = Z(-12); bd.position.set(bx, W3D.terrainH(bx, bz), bz); bd.rotation.y = yawFace(-1, 0); W3D.root.add(bd);   // faces visitors coming from the forecourt (+a = world -x)
    const host = P.interiorGroup || W3D.root;
    const st = sign(signTex(E('cotillion-thu')), 0.9, 1.12, 0.75); st.position.set(X(45.6), Y0 + F0, Z(-5.2)); st.rotation.y = yawFace(1, 0.4); host.add(st);
    const sf = sign(signTex(E('cotillion-fri')), 0.9, 1.12, 0.75); sf.position.set(X(30.4), Y0 + F0, Z(-5.0)); sf.rotation.y = yawFace(-1, 0.5); host.add(sf);
    P.addSpot('cotillion', ['cotillion-weekend', 'cotillion-board', 'cotillion-schedule'], X(67.6), 'ground', Z(-12), -90, 'Fowling Pond Cotillion Weekend - schedule', {menu: 'Cotillion Weekend - schedule board'});
    P.addSpot('cotillion-thu', ['cotillion-thanksgiving'], X(41.7), Y0 + F0, Z(-4.2), 0, "Cotillion Thursday 6:00 PM - Thanksgiving Dinner, Vestibule d'honneur", {menu: 'Cotillion: Thanksgiving Dinner'});
    window.FP_COTILLION.status.palace = true;
  });

  /* ---------------- spots that are not palace-relative ---------------- */
  const after = (k, label, t) => () => { const f = W3D.spots && W3D.spots[k]; if (!f) return setTimeout(after(k, label, t), 500); f(); if (label) setTimeout(() => hud(label), t || 5000); };
  const SP = {
    'cotillion-wed': after('versailles-mirrors', 'Cotillion Wednesday 7:00 PM - All Academies Dinner, Hall of Mirrors', 6000),
    'cotillion-fri': after('palais-bal', 'Cotillion Friday 8:00 PM - The Debutante Ball', 2500),
    'cotillion-masquerade': after('versailles-bal', null),
    'cotillion-afterparty': () => { const x = 866, z = -380; W3D.teleportTo(x, undefined, z, -90); setTimeout(() => hud('Cotillion Friday 11:30 PM till dawn - Afterparty at the Egyptian Temple'), 2500); },
    'cotillion-brunch': () => { const x = -800, z = 648 - 15; const t = () => W3D.teleportTo(x, W3D.groundAt ? gy(x, z) + 0.05 : undefined, z, 180); t(); setTimeout(t, 1500); setTimeout(() => { t(); hud('Cotillion Saturday 10:30 AM - Brunch on the Debutante Hotel lakeside terrace'); }, 3500); }
  };
  SP['cotillion-ball'] = SP['cotillion-fri']; SP['cotillion-dinner'] = SP['cotillion-wed'];
  (function reg() { if (!W3D.spots) return setTimeout(reg, 300); Object.assign(W3D.spots, SP);
    const ms = W3D.spots['cotillion-masquerade']; W3D.spots['cotillion-masquerade'] = function () { ms(); setTimeout(() => hud('Cotillion Saturday 8:00 PM - Masquerade Ball, Salle de bal'), 7500); }; })();

  /* ---------------- venue signs away from the palace (built when their site is near) ---------------- */
  const done = {};
  function place(id, tex, x, y, z, ry, host) { if (done[id]) return; const s = sign(tex, 0.9, 1.12, 0.75); s.position.set(x, y, z); s.rotation.y = ry; (host || W3D.root).add(s); done[id] = s; }
  setInterval(() => { try {
    if (!window.W3D_READY || !W3D.root || !window.THREE) return; const sc = document.querySelector('a-scene'), cam = sc && sc.camera; if (!cam) return; const e = cam.matrixWorld.elements, cx = e[12], cz = e[14];
    // afterparty: beside the temple approach, facing the arrival spot
    if (!done.temple && Math.hypot(cx - 866, cz + 380) < 600) { const x = 872, z = -385; place('temple', signTex(E('cotillion-afterparty')), x, gy(x, z), z, yawFace(-1, 0.3)); }
    // Versailles: Wednesday sign at the Hall of Mirrors door on the garden front; masquerade sign at the foot of the ballroom stair
    const V = window.JFVR_versailles; if (V && V.toW && V.GX !== undefined && Math.hypot(cx - V.GX, cz - V.GZ) < 1500) {
      const UX = Math.sin(291.84 * Math.PI / 180), UZ = -Math.cos(291.84 * Math.PI / 180);
      if (!done.wed) { const [x, z] = V.toW(9, -6); place('wed', signTex(E('cotillion-wed')), x, 14.72, z, yawFace(UX, UZ)); }
      if (!done.mask) { const [x, z] = V.toW(-60 - 7.4, 175 + 11.2); place('mask', signTex(E('cotillion-masquerade')), x, 14.72, z, yawFace(-UZ + UX * 0.4, UX + UZ * 0.4)); }
    }
    // brunch: tables with white linen and parasols on the hotel's lakeside terrace (debhotel.js builds the hotel when you are near)
    if (!done.brunch && W3D.root.getObjectByName && W3D.root.getObjectByName('debhotel') && window.FP_DEBBAL) {
      const T = THREE, D = FP_DEBBAL, K = D.Kit(T), M = D.mats(T), X0 = -800, Z0 = 648, y = gy(X0, Z0 - 10);
      for (const dx of [-13, -6.5, 6.5, 13]) { D.roundTable(K, T, X0 + dx, Z0 - 10.2, y, 6, 0xf6d7a8); K.cyl('v', 0xf7f3ea, X0 + dx, y + 2.55, Z0 - 10.2, 0.02, 1.5, 0.45, 12); K.cyl('gold', 0xd6ad4a, X0 + dx, y + 1.6, Z0 - 10.2, 0.025, 0.025, 1.9, 5); }
      const g = K.build('cotillion-brunch', M); W3D.root.add(g); done.brunch = g;
      place('brunchsign', signTex(E('cotillion-brunch')), X0 + 2.2, y, Z0 - 13.6, yawFace(0, -1));
    }
  } catch (err) { window.FP_COTILLION.status.err = String(err && err.stack || err); } }, 900);

  /* ---------------- menu: a 'Cotillion Weekend' group in Go to, and a VR bar button to the board ---------------- */
  function menus() {
    const pond = document.querySelector('#gs-pond .jf-body') || document.getElementById('go-far') || document.getElementById('ui');
    if (pond && !document.getElementById('cotillion-spots')) { const d = document.createElement('div'); d.id = 'cotillion-spots'; d.className = 'grp'; d.innerHTML = '<span class="sec">Cotillion Weekend</span>';
      [['cotillion', 'Schedule board'], ...EV.map(e => [e.key, e.day.slice(0, 3) + ' ' + e.time.replace(' - dawn', '') + ': ' + e.name])].forEach(([k, l]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = l; b.style.cssText = 'background:#e9dcae';
        b.addEventListener('click', ev => { ev.preventDefault(); go(k); }); d.appendChild(b); }); pond.appendChild(d); }
    const bar = document.getElementById('vrbar');
    if (bar && !document.getElementById('jfv-cotillion')) { const p = document.createElement('a-plane'); p.id = 'jfv-cotillion'; p.className = 'btn'; p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#e9dcae');
      const t = document.createElement('a-text'); t.setAttribute('value', 'Cotillion Weekend'); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 1.9); t.setAttribute('position', '0 0 0.005'); p.appendChild(t); p.addEventListener('click', () => go('cotillion')); bar.appendChild(p); }
  }
  const sc = document.querySelector('a-scene'); if (!sc) document.addEventListener('DOMContentLoaded', menus); else menus(); setTimeout(menus, 3000); setTimeout(menus, 9000);
})();
