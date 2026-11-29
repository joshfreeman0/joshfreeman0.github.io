/* Fowling Pond host for the shared companion module (staging, v1.2.12). Mounts the companion under its own entity on the scene (not W3D.root),
   so she stays with you in guest rooms (FP_ROOMS) and after teleports. ?companion=0 turns it off; ?pick=<id> chooses a character.
   Privacy: only the owner (B's FP_PRIVATE.isOwner(), window.FP_OWNER, or a companion passphrase the Worker accepts) gets the owner-only
   characters (they ship only inside the encrypted owner bundle). Everyone else gets the public guides. */
const QS = new URLSearchParams(location.search);
const MOD = new URL('../companion/companion.js?v=1.2.13p1', import.meta.url).href;
const PROXY = 'https://fp-companion.tesseractprogram.workers.dev/chat';
function playerId() { try { let id = localStorage.getItem('fpc.player'); if (!id) { id = 'p-' + Math.random().toString(36).slice(2, 10); localStorage.setItem('fpc.player', id); } return id; } catch (e) { return 'guest'; } }
let passOk = false, passTried = '', setOwnerFlag = false;
async function checkPass() {   // a stored passphrase only counts once the Worker accepts it
  let p = ''; try { p = (localStorage.getItem('fpc.pass') || '').trim(); } catch (e) {}
  if (!p) { passOk = false; passTried = ''; if (setOwnerFlag) { window.FP_OWNER = false; setOwnerFlag = false; } return; } if (p === passTried) return; passTried = p;
  try { const r = await fetch(PROXY + '?check=1', {method: 'POST', headers: {'Content-Type': 'application/json', 'X-FP-Pass': p}, body: '{}'}); passOk = r.ok; } catch (e) { passOk = false; }
  // A Worker-verified passphrase also makes B's FP_PRIVATE treat this browser as the owner (it reads window.FP_OWNER), so Josh can enter the house without signing in.
  if (passOk && window.FP_OWNER !== true) { window.FP_OWNER = true; setOwnerFlag = true; } else if (!passOk && setOwnerFlag) { window.FP_OWNER = false; setOwnerFlag = false; }
}
function isOwner() {
  try { if (window.FP_PRIVATE && window.FP_PRIVATE.isOwner && window.FP_PRIVATE.isOwner()) return true; } catch (e) {}
  return window.FP_OWNER === true || passOk;
}
function hideCompoundPeople(hide) {   // owner-only figures (SkinnedMesh under the private group)
  const S = document.querySelector('a-scene'), root = S && S.object3D; if (!root) return; const g = root.getObjectByName('fp-compound'); if (!g) return;
  g.traverse(o => { if (!o.isSkinnedMesh) return; let n = o; while (n.parent && n.parent !== g && n.parent.name !== 'fp-cottage') n = n.parent;
    if (n !== g && n.visible === hide) n.visible = !hide; });
}
async function go() {
  if (QS.get('companion') === '0') return;
  const sc = document.querySelector('a-scene');
  const root = document.createElement('a-entity'); root.id = 'fp-companions'; sc.appendChild(root);
  await new Promise(r => root.hasLoaded ? r() : root.addEventListener('loaded', r, {once: true}));
  await Promise.resolve(window.FP_PRIV_WAIT).catch(() => false);   // owner bundle (owner-only roster) first, when unlocked
  const {mount} = await import(MOD);
  const HQ = {x: 920, y: 34, z: -380};
  const camY = () => { const c = sc.camera; return c ? c.getWorldPosition(new THREE.Vector3()).y : HQ.y + 1.6; };
  let mode = null, busy = false;
  const start = async () => {
    await checkPass(); const owner = isOwner(); hideCompoundPeople(!owner);
    if (busy || owner === mode) return; busy = true;
    try {
      if (window.FPC && window.FPC.unmount) { try { window.FPC.unmount(); } catch (e) {} window.FPC = null; }
      mode = owner;
      const base = {
        playerId: playerId(), world: 'earth', privacy: true, isOwner: () => mode === true && isOwner(), wristPicker: true,
        quest: /OculusBrowser|Quest/i.test(navigator.userAgent),
        spawn: {x: 842.6, y: HQ.y + 0.3, z: -379.0, yaw: 90},      // on the bank terrace, a few steps in front of the arrival spot
        groundAt: (x, z) => (window.W3D && W3D.groundAt && !W3D.spaceView) ? W3D.groundAt(x, z, camY() + 0.4) : NaN,
        onEvent: e => { if (e.type === 'error') console.warn('[fpc]', e.error); if (e.type === 'owner') { passTried = ''; start(); } }
      };
      const opts = owner ? Object.assign(base, {pick: QS.get('pick') || (window.FP_FAMILY_ROSTER && FP_FAMILY_ROSTER.default) || undefined, family: true, follow: true, handsFree: true, tapToStart: true})
                         : Object.assign(base, {pick: QS.get('pick') || undefined, family: false, follow: true, handsFree: false, tapToStart: false});
      window.FPC = await mount(sc, root, opts);
      window.FPC_MODE = owner ? 'owner' : 'visitor';
    } finally { busy = false; }
  };
  await start();
  setInterval(() => { start().catch(e => console.warn('[fpc] remount', e)); }, 2000);   // owner status can change (sign-in, passphrase)
}
(function wait(n) { if (window.W3D_READY && document.querySelector('a-scene') && document.querySelector('a-scene').hasLoaded) go().catch(e => console.warn('[fpc] mount failed', e)); else if (n < 3000) setTimeout(() => wait(n + 1), 200); })(0);
