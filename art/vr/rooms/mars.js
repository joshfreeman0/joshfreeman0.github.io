/* Mars room (T-2, Nov 27 2026): Red Planet Lounge mounted INSIDE the Fowling Pond page by FP_ROOMS (fprooms.js, contract vr/ROOMS.md),
   so on Quest the rocket lands you on Mars with no page change and the same XR session.
   RPL is Me's code, loaded live from https://redplanetlounge.pages.dev/rpl-module.js (mountRPL / unmountRPL, docs README-mount.md);
   this file is only the Fowling Pond side of the hand-shake and never changes anything in RPL.
   - RPL drives the rig itself (walk, snap turn, fly, its own laser and wrist menu), so FP_ROOMS skips its spawn teleport (ownRig) and
     this adapter pauses Fowling Pond's controls while mounted: w3d-physics / w3d-keys on #rig, both laser-controls entities (snap-turn,
     w3d-teleport, thumbstick-move, menu-toggle, jf-pointer and their raycasters) and the desktop cursor; the VR menu bar is closed.
   - RPL holds rootEl at identity (absolute 1 m coordinates, pad about (-24, 0, 146)); the home world and Real Earth tiles are hidden by
     FP_ROOMS (W3D.spaceView, no new root.json) and RPL hides the other top-level scene children (hideHost) and restores them.
   - rpl-exit-request (ARES-7 shuttle / Return to Earth) -> FP_ROOMS.leave({arrive: true}): rocket ride home onto the launch pad.
   - The rig's position / rotation are saved here and put back on unmount (RPL also restores them).
   If the module can't load (offline, RPL down), mount throws, FP_ROOMS rolls back and the rocket retries once, then puts you back on
   the launch pad - it never navigates (Nov 28, Josh: "i don't like being thrown out of vr when flying to or from mars").
   Nov 28 (seamless): while RPL builds, a head-locked 'Approaching Mars' card with a moving star field shows inside the black fade
   (so a long load on Quest never looks frozen); a retry re-imports the module with a fresh URL (a failed import is cached);
   RPL's 2D 'Leave' / Fowling Pond links (age notice) are caught and leave the room in place instead of loading a new page. */
const RPL_URL = 'https://redplanetlounge.pages.dev/rpl-module.js';
const MOUNT_TIMEOUT = 90000;
let mod = null, host = null, exitH = null, btn2d = null, card = null, linkH = null, tries = 0;

// 'Approaching Mars' card: a small camera-locked panel + drifting stars drawn in front of FP_ROOMS' black fade (renderOrder above it)
function showCard(sceneEl) {
  const cam = sceneEl.camera; if (!cam || card) return;
  const g = new THREE.Group(); g.name = 'mars-loading';
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160; const c = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false});
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.156), mat); panel.position.set(0, -0.03, -0.9); panel.renderOrder = 1e4 + 7; g.add(panel);   // outside the 0.35 m fade sphere for easy focus; drawn after it (renderOrder, no depth test)
  const n = 220, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 2.4; pos[i * 3 + 1] = (Math.random() - 0.5) * 2.4; pos[i * 3 + 2] = -0.4 - Math.random() * 1.6; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({color: 0xffffff, size: 1.6, sizeAttenuation: false, depthTest: false, depthWrite: false, transparent: true, opacity: 0.9, fog: false})); stars.renderOrder = 1e4 + 6; g.add(stars);
  cam.add(g); const t0 = performance.now(); let last = -1;
  const draw = sec => { c.clearRect(0, 0, 512, 160); c.fillStyle = 'rgba(14,8,6,0.82)'; c.fillRect(0, 0, 512, 160); c.strokeStyle = '#ff9a6b'; c.lineWidth = 4; c.strokeRect(2, 2, 508, 156);
    c.fillStyle = '#ffd2b8'; c.font = 'bold 40px Arial, sans-serif'; c.textAlign = 'center'; c.fillText('Approaching Mars', 256, 64);
    c.fillStyle = '#fff'; c.font = '26px Arial, sans-serif'; c.fillText((tries > 1 ? 'Retrying' : 'Red Planet Lounge loading') + '.'.repeat(1 + sec % 3), 256, 112); tex.needsUpdate = true; };
  const tick = () => { if (!card) return; const sec = Math.floor((performance.now() - t0) / 600); if (sec !== last) { last = sec; draw(sec); }
    for (let i = 0; i < n; i++) { let z = pos[i * 3 + 2] + 0.012; if (z > -0.4) z = -2.0; pos[i * 3 + 2] = z; } sg.attributes.position.needsUpdate = true; };
  card = {g};
  // tick on A-Frame's own loop (works in and out of XR)
  card.beh = {tick: () => tick(), el: {isPlaying: true}}; sceneEl.addBehavior(card.beh);
}
function hideCard(sceneEl) { if (!card) return; const k = card; card = null;
  try { sceneEl.removeBehavior && sceneEl.removeBehavior(k.beh); } catch (e) {}
  if (k.g.parent) k.g.parent.remove(k.g); k.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); }
// RPL's own 2D links back to Fowling Pond (age notice 'Leave', etc.) would load a new page: leave the Mars room in place instead
function catchLinks(ctx) { linkH = e => { const a = e.target && e.target.closest && e.target.closest('a[href]'); if (!a) return;
    if (/joshfreeman\.org\/art\/vr(\/|\?|$)|redplanetlounge\.pages\.dev/.test(a.href) && (a.closest('#rpl-age') || a.closest('#rpl-mount-ui') || a.closest('[id^="rpl-"]'))) { e.preventDefault(); e.stopPropagation(); ctx.leave({arrive: true}); } };
  document.addEventListener('click', linkH, true); }
async function loadRPL() { tries++;
  try { return await import(tries > 1 ? RPL_URL + '?r=' + Date.now() : RPL_URL); }
  catch (e) { tries++; return await import(RPL_URL + '?r=' + Date.now()); } }
// RPL (deploy cb078b33) uses its own LoadingManager and rpl- prefixed DOM ids, and shows its own touch controls when mounted on
// touch devices (hidden in XR), so no loader / id / touch workarounds are needed here.

function pauseHost(sceneEl) {
  const rig = document.querySelector('#rig'), S = {rig, comps: [], els: [], bar: null, rigP: null, rigQ: null};
  if (rig) { S.rigP = rig.object3D.position.clone(); S.rigQ = rig.object3D.quaternion.clone();
    for (const c of ['w3d-physics', 'w3d-keys']) { const k = rig.components[c]; if (k && k.isPlaying) { k.pause(); S.comps.push(k); } } }
  // close the Fowling Pond VR menu if it is open (menu-toggle is paused below, so it stays closed)
  const bar = document.getElementById('vrbar'), mt = document.querySelector('[menu-toggle]');
  if (bar && bar.object3D.visible && mt && mt.components['menu-toggle']) try { mt.components['menu-toggle'].toggle(); } catch (e) {}
  if (bar) { S.bar = bar.object3D.visible; bar.object3D.visible = false; }
  // FP's controller entities (lasers, teleport, snap turn, stick walking, menu toggle) and the desktop mouse cursor: paused + hidden
  document.querySelectorAll('[laser-controls], #rig [cursor]').forEach(el => { S.els.push([el, el.object3D.visible, el.isPlaying]); if (el.isPlaying) el.pause(); el.object3D.visible = false; });
  if (window.JFVR) { S.fly = JFVR.fly; JFVR.fly = false; }
  // FP's phone joystick / fly buttons (locomotion.js) would sit on top of RPL's own touch controls: hide them while on Mars
  S.dom = [...document.querySelectorAll('#tjoy, #tfly')].map(el => [el, el.style.display]); S.dom.forEach(([el]) => { el.style.display = 'none'; });
  return S;
}
function restoreHost(S) {
  if (!S) return;
  if (S.rig && S.rigP) { S.rig.object3D.position.copy(S.rigP); S.rig.object3D.quaternion.copy(S.rigQ); const ph = S.rig.components['w3d-physics']; if (ph && ph.prev) ph.prev.copy(S.rigP); }
  S.comps.forEach(k => { try { k.play(); } catch (e) {} });
  S.els.forEach(([el, vis, playing]) => { el.object3D.visible = vis; if (playing && !el.isPlaying) try { el.play(); } catch (e) {} });
  (S.dom || []).forEach(([el, d]) => { el.style.display = d; });
  const bar = document.getElementById('vrbar'); if (bar && S.bar != null) bar.object3D.visible = false;   // menu comes back closed
}
function addBackButton(ctx) {   // 2D (desktop / phone): RPL's own 2D menus are not shown when mounted, so offer a plain way home
  btn2d = document.createElement('button'); btn2d.id = 'mars-back2d'; btn2d.type = 'button'; btn2d.textContent = 'Return to Earth';
  btn2d.style.cssText = 'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:30;padding:10px 16px;border:0;border-radius:10px;background:#ff9a6b;color:#111;font:600 15px system-ui,sans-serif';
  btn2d.addEventListener('click', () => ctx.leave({arrive: true})); document.body.appendChild(btn2d);
  // phones: RPL's touch stick / Fly / Jump sit along the bottom (body.rpl-touch), so FP's bottom bar (#ui) steps aside and the button goes up top
  if (document.body.classList.contains('rpl-touch')) { btn2d.style.bottom = 'auto'; btn2d.style.top = '12px';
    const tb = document.getElementById('ui'); if (tb && host) { host.dom.push([tb, tb.style.display]); tb.style.display = 'none'; } }
}

const ROOM = {
  ownRig: true,                    // RPL places and moves the rig; FP_ROOMS must not teleport it to a spawn point
  env: {background: 0x000000, fog: null, far: 30000},
  async mount(sceneEl, rootEl, ctx) {
    showCard(sceneEl);
    try { if (!mod) mod = await loadRPL(); } catch (e) { hideCard(sceneEl); throw e; }
    if (mod.isMounted && mod.isMounted()) mod.unmountRPL();
    host = pauseHost(sceneEl);
    exitH = () => setTimeout(() => { if (window.FP_ROOMS && FP_ROOMS.current === 'mars' && !FP_ROOMS.busy) ctx.leave({arrive: true}); }, 0);
    rootEl.addEventListener('rpl-exit-request', exitH);
    const spot = (ctx.opts && ctx.opts.spot) || 'pad';
    let to = 0;
    try {
      const h = await Promise.race([
        mod.mountRPL(sceneEl, rootEl, {spot, rig: document.querySelector('#rig') || undefined, hideHost: true}),
        new Promise((_, rej) => { to = setTimeout(() => rej(new Error('Red Planet Lounge took too long to load')), MOUNT_TIMEOUT); })]);
      clearTimeout(to);
      window.FP_MARS = {rpl: h.rpl, ready: h.ready, requestExit: h.requestExit, leave: () => ctx.leave({arrive: true})};
      h.ready.then(() => console.log('rooms: mars ready')).catch(() => {});
    } catch (e) {
      clearTimeout(to); hideCard(sceneEl); try { mod.unmountRPL(); } catch (e2) {} mod = null;   // next try re-imports with a fresh URL
      rootEl.removeEventListener('rpl-exit-request', exitH); exitH = null; restoreHost(host); host = null; throw e;
    }
    hideCard(sceneEl); tries = 0; catchLinks(ctx);
    addBackButton(ctx);
  },
  unmount() {
    let stats = null; try { stats = mod && mod.unmountRPL(); } catch (e) { console.warn('rooms: unmountRPL', e); }
    const root = document.getElementById('fproom-mars'); if (root && exitH) root.removeEventListener('rpl-exit-request', exitH); exitH = null;
    if (btn2d) { btn2d.remove(); btn2d = null; }
    if (linkH) { document.removeEventListener('click', linkH, true); linkH = null; } hideCard(document.querySelector('a-scene'));
    restoreHost(host); host = null; delete window.FP_MARS;
    if (stats) console.log('rooms: mars unmounted ' + JSON.stringify(stats));
  }
};
export default ROOM;
if (window.FP_ROOMS && window.FP_ROOMS.register) window.FP_ROOMS.register(window.FP_ROOMS.pending || 'mars', ROOM);
