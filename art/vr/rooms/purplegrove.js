// World room: Purple Grove — a dusk clearing of purple-leaved trees and aster meadows.
// Astrid: friendly stylized figure from Josh's description (tall Nordic blonde, short swept blond hair), not a likeness.
import {kit, skyAndLight, flat, panel, tag, navPost, person, animate, button} from './common.js?v=1';

let onTick = null;

const ROOM = {
  env: {background: 0x6a4a7a, fog: [0x7a5a8a, 40, 420], far: 2500},
  spawn: {x: 0, y: 0, z: 6.5, yaw: 0},
  ground: () => 0,
  blocked: (x, z) => Math.hypot(x, z) > 38 || Math.hypot(x - 1.1, z + 0.4) < 0.4,
  async mount(sceneEl, rootEl, ctx) {
    const T = ctx.THREE, g = new T.Group(); rootEl.object3D.add(g);
    // violet dusk sky, soft lavender horizon, purple-earth fill light
    skyAndLight(T, g, 0x2a1840, 0xc9a0d8, 0x4a3558, [35, 55, -20], 1.15);
    flat(T, g, 900, 0x3d4a32, -0.04);

    const K = kit(T);
    // central meadow: soft moss, then a ring of purple wildflowers
    K.box(22, 0.06, 22, 0x4f6a3a, [0, 0.01, -2]);
    K.box(10, 0.05, 10, 0x5a7344, [0, 0.02, -1]);
    // stone path from spawn to Astrid
    for (let i = 0; i < 8; i++) {
      const z = 5.2 - i * 0.85, w = 0.9 - i * 0.02;
      K.box(w, 0.04, 0.7, i % 2 ? 0x8a8490 : 0x7a7480, [Math.sin(i * 0.4) * 0.15, 0.03, z], [0, i * 4, 0]);
    }
    // low stone bench
    K.box(1.6, 0.12, 0.45, 0x6e6878, [-2.4, 0.28, 0.6]); K.box(0.18, 0.28, 0.4, 0x5a5464, [-3.05, 0.14, 0.6]); K.box(0.18, 0.28, 0.4, 0x5a5464, [-1.75, 0.14, 0.6]);

    // purple grove trees: dark trunks + layered violet / plum crowns
    const tree = (x, z, s, lean) => {
      const f = K.frame(x, 0, z, lean || 0);
      K.cyl(0.14 * s, 0.22 * s, 2.6 * s, 0x3a2a28, [0, 1.3 * s, 0], 7, null, f);
      K.ico(1.1 * s, 0x6b3d8a, [0, 3.1 * s, 0], [1.2, 0.95, 1.15], null, f);
      K.ico(0.85 * s, 0x8a4fa8, [0.35 * s, 3.5 * s, 0.1 * s], [1.1, 0.9, 1.1], null, f);
      K.ico(0.7 * s, 0xa06bc0, [-0.3 * s, 3.7 * s, -0.15 * s], [1, 0.85, 1], null, f);
      K.ico(0.55 * s, 0xc49ae0, [0.05 * s, 4.15 * s, 0.05 * s], [0.95, 0.75, 0.95], null, f);
    };
    [
      [-7.5, -4, 1.15, 8], [-10, 2, 1.0, -12], [-12.5, -8, 1.25, 20],
      [8, -3, 1.1, -6], [11, 1.5, 0.95, 14], [9.5, -9, 1.2, -18],
      [-5, -14, 1.35, 5], [4.5, -15, 1.3, -8], [-14, 8, 1.05, 25],
      [13, 7, 1.15, -22], [0, -20, 1.4, 0], [-8, 10, 0.9, 10], [7, 11, 0.95, -15]
    ].forEach(p => tree(...p));

    // understory bushes in plum / mauve
    [[-3.5, -6, 0.7], [3.2, -7, 0.65], [-6, 0.5, 0.55], [5.5, -0.5, 0.6], [-1.5, -11, 0.8], [2, -12, 0.75]].forEach(([x, z, s]) => {
      K.ico(0.55 * s, 0x5a3870, [x, 0.45 * s, z], [1.4, 0.7, 1.3]);
      K.ico(0.35 * s, 0x7a4a94, [x + 0.2 * s, 0.7 * s, z], [1.1, 0.65, 1.1]);
    });

    // aster / wildflower dots on the meadow
    const petals = [0x8f7ac8, 0xb08ad8, 0xd4a0e8, 0x6a4aa0, 0xc9a0d8];
    for (let i = 0; i < 48; i++) {
      const a = i * 1.37, r = 2.2 + (i % 7) * 1.15 + (i % 3) * 0.35;
      const x = Math.cos(a) * r, z = Math.sin(a) * r - 2;
      if (Math.hypot(x - 1.1, z + 0.4) < 1.2) continue;
      K.cyl(0.012, 0.012, 0.28, 0x3a6a38, [x, 0.14, z], 4);
      K.sph(0.055, petals[i % petals.length], [x, 0.32, z], null, 5);
    }

    // floating dusk motes (built into scenery mesh; a few more as animated sprites below)
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2, r = 4 + (i % 4);
      K.sph(0.04, 0xe8c8ff, [Math.cos(a) * r, 1.2 + (i % 5) * 0.35, Math.sin(a) * r - 3], null, 4);
    }

    // Astrid — stylized public gardener (kit figure like Mana / Anna). Mauve dress #8a6f9e.
    const AX = 1.1, AZ = -0.4;
    const af = K.frame(AX, 0, AZ, -18);
    person(K, af, {
      skin: 0xf2d0b4,
      hair: 0xead7a8,
      hairStyle: 'bob',
      top: 0x8a6f9e,
      bottom: 0x8a6f9e,
      dress: true,
      shoes: 0x5a4860,
      h: 1.8
    });
    // small watering can at her feet (gardening)
    K.cyl(0.07, 0.09, 0.14, 0x6a7a88, [AX - 0.45, 0.1, AZ + 0.25], 8);
    K.box(0.16, 0.03, 0.04, 0x6a7a88, [AX - 0.58, 0.16, AZ + 0.25], [0, 0, 25]);
    K.box(0.05, 0.08, 0.02, 0x6a7a88, [AX - 0.38, 0.18, AZ + 0.25]);

    g.add(K.build({jitter: 0.07}));
    tag(T, g, 'Astrid', [AX, 2.05, AZ], 0);

    // soft swaying light motes
    const motes = new T.Group(); g.add(motes);
    const MK = kit(T);
    for (let i = 0; i < 10; i++) MK.sph(0.035, 0xf0d8ff, [(i % 5) * 1.6 - 3.2, 0, Math.floor(i / 5) * 2.2 - 1], null, 4);
    const moteMesh = MK.build({jitter: 0}); moteMesh.material = new T.MeshBasicMaterial({color: 0xf0d8ff, transparent: true, opacity: 0.55, depthWrite: false});
    motes.add(moteMesh);
    let t = 0;
    onTick = (dt) => {
      t += dt;
      motes.position.y = 1.4 + Math.sin(t * 0.7) * 0.12;
      motes.rotation.y = t * 0.15;
      moteMesh.material.opacity = 0.4 + Math.sin(t * 1.8) * 0.15;
    };
    animate(rootEl, dt => onTick && onTick(dt));

    panel(T, g, [
      'Purple Grove',
      'A quiet dusk clearing ringed by purple-leaved trees and New England aster meadows.',
      'Astrid, a friendly drawn gardener, tends the flowers here at dusk — watering, walking the path, and watching the light change.',
      'A stylized figure, not a portrait.'
    ], {p: [-3.6, 1.65, 3.4], ry: 35, w: 2.4, pxh: 700, fs: 32, bg: '#1a1228', edge: '#c9a0d8', title: '#e8c8ff'});

    button(rootEl, 'Wave to Astrid', [2.4, 1.15, 2.8], -25, '#d4b0e8', () => {
      ctx.toast('Astrid smiles and lifts a hand — the grove stays quiet.');
    }, 1.6);

    navPost(rootEl, 'purplegrove', [-2.8, 1.3, 4.2], 40);
  },
  unmount() { onTick = null; }
};

export default ROOM;
if (window.FP_ROOMS && window.FP_ROOMS.register) window.FP_ROOMS.register(window.FP_ROOMS.pending || 'purplegrove', ROOM);
