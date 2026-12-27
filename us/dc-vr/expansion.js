// Washington, D.C. VR Architectural Expansion Module
// 1. New Classical White House State Ballroom (East Wing exterior & walkable interior)
// 2. The Diamond: the original 10-by-10-mile federal district (100 square miles)
// 3. All 40 D.C. Boundary Marker Replacements (4 cornerstones + 36 intermediate stones)
// 4. Jones Point civic setting: new south marker in an open-air pavilion,
//    1794 replacement cornerstone in the Boundary Marker Museum, lighthouse set well back

// One scene unit is one meter. The Diamond is a square 10 miles on each side,
// rotated so its corners point north, south, east, and west. Half the diagonal
// is therefore 5√2 miles.
export const DIAMOND_SIDE_MILES = 10;
export const DIAMOND_HALF_DIAGONAL_M = 5 * Math.SQRT2 * 1609.344;
export const DIAMOND_SOUTH = { x: 0, z: DIAMOND_HALF_DIAGONAL_M };

function makeCanvasTexture(width, height, drawFn) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const g = c.getContext('2d');
  drawFn(g, width, height);
  return c;
}

function makeBallroomFloorTexture(THREE) {
  const c = makeCanvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#efe7d6';
    g.fillRect(0, 0, w, h);
    const step = 64;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const even = ((x / step) + (y / step)) % 2 === 0;
        g.fillStyle = even ? '#e6dbc4' : '#f3ece0';
        g.fillRect(x, y, step, step);
        g.strokeStyle = 'rgba(180,148,76,0.34)';
        g.lineWidth = 2;
        g.strokeRect(x + 2, y + 2, step - 4, step - 4);
        g.beginPath();
        g.moveTo(x + step / 2, y + 6);
        g.lineTo(x + step - 6, y + step / 2);
        g.lineTo(x + step / 2, y + step - 6);
        g.lineTo(x + 6, y + step / 2);
        g.closePath();
        g.strokeStyle = 'rgba(196,160,72,0.28)';
        g.stroke();
      }
    }
  });
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWeatheredSandstoneTexture(THREE) {
  const c = makeCanvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#b9a68a';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 480; i++) {
      const x = (i * 73) % w;
      const y = (i * 139) % h;
      const r = 4 + (i % 14);
      g.fillStyle = i % 3 === 0 ? 'rgba(110,95,74,0.16)' : (i % 3 === 1 ? 'rgba(218,205,180,0.14)' : 'rgba(92,98,80,0.11)');
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = 'rgba(72,62,48,0.35)';
    g.lineWidth = 3;
    g.strokeRect(24, 62, w - 48, 86);
    g.fillStyle = 'rgba(65,55,42,0.48)';
    g.font = 'bold 20px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('JURISDICTION', w / 2, 96);
    g.fillText('OF THE U.S.', w / 2, 124);
    g.font = '18px Georgia, serif';
    g.fillText('1791', w / 2, 146);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSignTexture(THREE, title, subtitle = '', bg = '#14263f', fg = '#f6f1e3', border = '#d4af37', w = 1024, h = 256) {
  const c = makeCanvasTexture(w, h, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = border;
    g.lineWidth = 10;
    g.strokeRect(12, 12, w - 24, h - 24);
    g.fillStyle = fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (subtitle) {
      const tSize = Math.max(18, Math.min(44, Math.floor((w - 64) / (Math.max(title.length, 1) * 0.62))));
      const sSize = Math.max(14, Math.min(28, Math.floor((w - 64) / (Math.max(subtitle.length, 1) * 0.58))));
      g.font = 'bold ' + tSize + 'px Georgia, serif';
      g.fillText(title, w / 2, h * 0.40);
      g.fillStyle = border;
      g.font = '600 ' + sSize + 'px Georgia, serif';
      g.fillText(subtitle, w / 2, h * 0.72);
    } else {
      const tSize = Math.max(20, Math.min(52, Math.floor((w - 64) / (Math.max(title.length, 1) * 0.62))));
      g.font = 'bold ' + tSize + 'px Georgia, serif';
      g.fillText(title, w / 2, h * 0.52);
    }
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMuseumPanelTexture(THREE, heading, lines, showDiamondMap = false) {
  const c = makeCanvasTexture(512, 640, (g, w, h) => {
    g.fillStyle = '#faf6ec';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#14263f';
    g.lineWidth = 12;
    g.strokeRect(10, 10, w - 20, h - 20);
    g.strokeStyle = '#c59b27';
    g.lineWidth = 4;
    g.strokeRect(24, 24, w - 48, h - 48);
    g.fillStyle = '#14263f';
    g.fillRect(34, 34, w - 68, 76);
    g.fillStyle = '#f6f1e3';
    g.font = 'bold 26px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(heading, w / 2, 72);

    let y = 148;
    if (showDiamondMap) {
      const cx = w / 2, cy = 248, r = 102;
      g.save();
      g.beginPath();
      g.moveTo(cx, cy - r);
      g.lineTo(cx + r, cy);
      g.lineTo(cx, cy + r);
      g.lineTo(cx - r, cy);
      g.closePath();
      g.fillStyle = '#dce7f2';
      g.fill();
      g.beginPath();
      g.moveTo(cx - r, cy);
      g.lineTo(cx - 18, cy - 12);
      g.lineTo(cx + 12, cy + r);
      g.lineTo(cx, cy + r);
      g.closePath();
      g.fillStyle = 'rgba(20,38,63,0.22)';
      g.fill();
      g.beginPath();
      g.moveTo(cx - 76, cy - 64);
      g.quadraticCurveTo(cx - 26, cy - 8, cx + 10, cy + r + 8);
      g.strokeStyle = '#2d6d99';
      g.lineWidth = 10;
      g.stroke();
      g.beginPath();
      g.moveTo(cx, cy - r);
      g.lineTo(cx + r, cy);
      g.lineTo(cx, cy + r);
      g.lineTo(cx - r, cy);
      g.closePath();
      g.strokeStyle = '#c59b27';
      g.lineWidth = 5;
      g.stroke();
      const pts = [[cx, cy + r], [cx - r, cy], [cx, cy - r], [cx + r, cy]];
      g.fillStyle = '#14263f';
      for (let s = 0; s < 4; s++) {
        const a = pts[s], b = pts[(s + 1) % 4];
        for (let i = 0; i < 10; i++) {
          const t = i / 10;
          g.beginPath();
          g.arc(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, i === 0 ? 5 : 2.6, 0, Math.PI * 2);
          g.fill();
        }
      }
      g.fillStyle = '#14263f';
      g.font = 'bold 15px system-ui, sans-serif';
      g.fillText('N', cx, cy - r - 12);
      g.fillText('S Jones Point', cx, cy + r + 16);
      g.fillText('W', cx - r - 14, cy + 4);
      g.fillText('E', cx + r + 14, cy + 4);
      g.fillStyle = '#1d3c63';
      g.font = 'bold 13px system-ui, sans-serif';
      g.fillText('VA RETURNED', cx - 44, cy + 36);
      g.fillText('MD', cx + 38, cy - 26);
      g.restore();
      y = 394;
    }

    g.fillStyle = '#1d2a38';
    g.font = '21px Georgia, serif';
    g.textAlign = 'left';
    for (const line of lines) {
      g.fillText(line, 44, y);
      y += 30;
    }
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---------------------------------------------------------------------------
// 1. NEW CLASSICAL WHITE HOUSE STATE BALLROOM (EAST WING)
//    Placed at whGroup local (62, 0, 2) -> World (62, 0, -138)
// ---------------------------------------------------------------------------
export function buildStateBallroom(THREE, whGroup, MAT, helpers) {
  const { box, makeColumn, makePediment, addFloodLight } = helpers;
  const g = new THREE.Group();
  g.position.set(62, 0, 2);
  whGroup.add(g);

  const W = 34;
  const D = 40;
  const H = 16.4;

  const ballroomFloorMat = new THREE.MeshStandardMaterial({
    map: makeBallroomFloorTexture(THREE),
    roughness: 0.34,
    metalness: 0.08,
  });
  const creamPlaster = new THREE.MeshStandardMaterial({ color: 0xf7f2e6, roughness: 0.78 });
  const giltMat = new THREE.MeshStandardMaterial({ color: 0xd9b343, roughness: 0.28, metalness: 0.84 });
  const crimsonVelvet = new THREE.MeshStandardMaterial({ color: 0x7a1c24, roughness: 0.85 });
  const crystalGlow = new THREE.MeshStandardMaterial({
    color: 0xfff8e2,
    emissive: 0xffdf9e,
    emissiveIntensity: 1.15,
    roughness: 0.15,
    metalness: 0.2,
  });
  const linenMat = new THREE.MeshStandardMaterial({ color: 0xfbf9f3, roughness: 0.9 });

  // Seamless classical connecting hyphen to East Colonnade
  g.add(box(4.8, 7.6, 8.0, MAT.whiteHouse, -18.5, 3.8, -1.0));
  g.add(box(5.0, 0.9, 8.4, MAT.whiteTrim, -18.5, 7.9, -1.0));

  // Rusticated granite plinth & walkable inlaid floor
  g.add(box(W + 1.2, 0.9, D + 1.2, MAT.granite, 0, 0.45, 0));
  g.add(box(W - 1.2, 0.12, D - 1.2, ballroomFloorMat, 0, 0.92, 0, false, true));

  const wallT = 0.9;
  function addPier(w, h, d, x, y, z) {
    g.add(box(w, h, d, MAT.whiteHouse, x, y, z));
  }

  // East & West walls: 5 arched Venetian window bays along z = -14, -7, 0, +7, +14
  const bayZs = [-14, -7, 0, 7, 14];
  for (const side of [-1, 1]) {
    const wx = side * (W / 2 - wallT / 2);
    addPier(wallT, 2.2, D, wx, 2.0, 0);
    addPier(wallT, H - 11.4, D, wx, 11.4 + (H - 11.4) / 2, 0);
    const pierZs = [-17.8, -10.5, -3.5, 3.5, 10.5, 17.8];
    for (const pz of pierZs) {
      const pw = Math.abs(pz) > 16 ? 4.2 : 2.6;
      addPier(wallT, 8.5, pw, wx, 7.2, pz);
      g.add(box(0.45, 12.2, 0.95, MAT.whiteTrim, wx + side * 0.52, 7.6, pz));
      g.add(box(0.65, 0.7, 1.2, MAT.whiteTrim, wx + side * 0.52, 13.8, pz));
      const ic = makeColumn(11.6, 0.36, MAT.whiteTrim, 'ionic');
      ic.position.set(wx - side * 1.15, 0.95, pz);
      g.add(ic);
      g.add(box(0.95, 0.35, 0.95, giltMat, wx - side * 1.15, 12.5, pz));
    }
    for (const bz of bayZs) {
      g.add(box(0.12, 8.3, 4.3, MAT.clearGlass, wx, 7.2, bz, false, false));
      g.add(box(0.18, 8.3, 0.14, MAT.whiteTrim, wx, 7.2, bz, false, false));
      g.add(box(0.18, 0.14, 4.3, MAT.whiteTrim, wx, 6.4, bz, false, false));
      g.add(box(0.18, 0.14, 4.3, MAT.whiteTrim, wx, 9.2, bz, false, false));
      const arch = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.22, 8, 20, Math.PI), MAT.whiteTrim);
      arch.rotation.y = Math.PI / 2;
      arch.position.set(wx + side * 0.45, 9.4, bz);
      g.add(arch);
      const gArch = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.16, 8, 20, Math.PI), giltMat);
      gArch.rotation.y = Math.PI / 2;
      gArch.position.set(wx - side * 0.45, 9.4, bz);
      g.add(gArch);
      g.add(box(0.28, 8.2, 0.52, crimsonVelvet, wx - side * 0.52, 7.1, bz - 1.95, false, false));
      g.add(box(0.28, 8.2, 0.52, crimsonVelvet, wx - side * 0.52, 7.1, bz + 1.95, false, false));
      g.add(box(0.32, 0.55, 4.5, giltMat, wx - side * 0.52, 11.35, bz, false, false));
    }
  }

  // North wall (behind State Dais)
  const nz = -D / 2 + wallT / 2;
  addPier(W, 2.2, wallT, 0, 2.0, nz);
  addPier(W, H - 11.4, wallT, 0, 11.4 + (H - 11.4) / 2, nz);
  addPier(12.2, 8.5, wallT, 0, 7.2, nz);
  for (const px of [-14.2, -7.2, 7.2, 14.2]) {
    addPier(3.0, 8.5, wallT, px, 7.2, nz);
    g.add(box(0.95, 12.2, 0.45, MAT.whiteTrim, px, 7.6, nz - 0.52));
  }
  for (const bx of [-10.7, 10.7]) {
    g.add(box(4.1, 8.3, 0.12, MAT.clearGlass, bx, 7.2, nz, false, false));
    g.add(box(4.1, 0.14, 0.18, MAT.whiteTrim, bx, 6.4, nz, false, false));
    g.add(box(4.1, 0.14, 0.18, MAT.whiteTrim, bx, 9.2, nz, false, false));
    g.add(box(0.14, 8.3, 0.18, MAT.whiteTrim, bx, 7.2, nz, false, false));
  }

  // South wall (grand open central portal + flanking arched windows)
  const sz = D / 2 - wallT / 2;
  addPier(12.2, 2.2, wallT, -10.9, 2.0, sz);
  addPier(12.2, 2.2, wallT, 10.9, 2.0, sz);
  addPier(W, H - 11.4, wallT, 0, 11.4 + (H - 11.4) / 2, sz);
  for (const px of [-14.8, -6.4, 6.4, 14.8]) {
    addPier(3.0, 8.5, wallT, px, 7.2, sz);
    g.add(box(0.95, 12.2, 0.45, MAT.whiteTrim, px, 7.6, sz + 0.52));
  }
  addPier(9.8, 3.0, wallT, 0, 9.9, sz);
  g.add(box(10.2, 0.45, 1.15, giltMat, 0, 8.45, sz));
  for (const bx of [-10.6, 10.6]) {
    g.add(box(4.3, 8.3, 0.12, MAT.clearGlass, bx, 7.2, sz, false, false));
    g.add(box(4.3, 0.14, 0.18, MAT.whiteTrim, bx, 6.4, sz, false, false));
    g.add(box(4.3, 0.14, 0.18, MAT.whiteTrim, bx, 9.2, sz, false, false));
    g.add(box(0.14, 8.3, 0.18, MAT.whiteTrim, bx, 7.2, sz, false, false));
    g.add(box(0.52, 8.2, 0.28, crimsonVelvet, bx - 1.9, 7.1, sz - 0.52, false, false));
    g.add(box(0.52, 8.2, 0.28, crimsonVelvet, bx + 1.9, 7.1, sz - 0.52, false, false));
    g.add(box(4.5, 0.55, 0.32, giltMat, bx, 11.35, sz - 0.52, false, false));
  }

  // Exterior Classical Entablature, Roof Parapet Balustrade & Low Hipped Slate Roof
  g.add(box(W + 1.8, 1.1, D + 1.8, MAT.whiteTrim, 0, H + 0.55, 0));
  g.add(box(W + 0.6, 1.1, D + 0.6, MAT.whiteTrim, 0, H + 1.55, 0));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(21.2, 3.0, 4), MAT.slateRoof);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(0.96, 1, 1.12);
  roof.position.set(0, H + 3.2, 0);
  g.add(roof);

  // Grand Pedimented Classical South Portico
  g.add(box(20, 0.9, 7.2, MAT.granite, 0, 0.45, D / 2 + 3.5));
  for (let s = 0; s < 4; s++) {
    g.add(box(14 + s * 0.9, 0.22, 1.2, MAT.marble, 0, 0.11 + (3 - s) * 0.22, D / 2 + 7.2 + s * 0.9));
  }
  for (let i = 0; i < 6; i++) {
    const col = makeColumn(13.6, 0.48, MAT.whiteTrim, 'ionic');
    col.position.set(-8.5 + i * 3.4, 0.9, D / 2 + 5.8);
    g.add(col);
  }
  g.add(box(20.6, 1.1, 7.4, MAT.whiteTrim, 0, 15.0, D / 2 + 3.4));
  const southPed = makePediment(20.6, 3.6, 1.1, MAT.whiteTrim);
  southPed.position.set(0, 15.55, D / 2 + 6.5);
  g.add(southPed);

  // Grand Pedimented Classical East Portico
  g.add(box(6.8, 0.9, 20, MAT.granite, W / 2 + 3.3, 0.45, 0));
  for (let i = 0; i < 6; i++) {
    const col = makeColumn(13.6, 0.48, MAT.whiteTrim, 'ionic');
    col.position.set(W / 2 + 5.4, 0.9, -8.5 + i * 3.4);
    g.add(col);
  }
  g.add(box(7.0, 1.1, 20.6, MAT.whiteTrim, W / 2 + 3.2, 15.0, 0));
  const eastPed = makePediment(20.6, 3.6, 1.1, MAT.whiteTrim);
  eastPed.rotation.y = Math.PI / 2;
  eastPed.position.set(W / 2 + 6.1, 15.55, 0);
  g.add(eastPed);

  // Coffered Ceiling with gold-leaf molding ribs
  g.add(box(W - 1.2, 0.5, D - 1.2, creamPlaster, 0, 14.4, 0, false, false));
  for (let cx = -11; cx <= 11; cx += 11) {
    g.add(box(0.75, 0.65, D - 2.0, MAT.whiteTrim, cx, 13.9, 0, false, false));
    g.add(box(0.85, 0.16, D - 2.0, giltMat, cx, 13.55, 0, false, false));
  }
  for (let cz = -15; cz <= 15; cz += 7.5) {
    g.add(box(W - 2.0, 0.65, 0.75, MAT.whiteTrim, 0, 13.9, cz, false, false));
    g.add(box(W - 2.0, 0.16, 0.85, giltMat, 0, 13.55, cz, false, false));
  }
  g.add(box(W - 1.6, 0.45, 0.6, giltMat, 0, 13.2, -D / 2 + 1.1, false, false));
  g.add(box(W - 1.6, 0.45, 0.6, giltMat, 0, 13.2, D / 2 - 1.1, false, false));
  g.add(box(0.6, 0.45, D - 1.6, giltMat, -W / 2 + 1.1, 13.2, 0, false, false));
  g.add(box(0.6, 0.45, D - 1.6, giltMat, W / 2 - 1.1, 13.2, 0, false, false));

  // 3 Monumental Tiered Crystal & Gold Chandeliers
  for (const cz of [-10.5, 0.5, 11.5]) {
    const ch = new THREE.Group();
    ch.position.set(0, 13.8, cz);
    const rosette = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 0.25, 24), giltMat);
    ch.add(rosette);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 10), giltMat);
    stem.position.y = -1.8;
    ch.add(stem);
    for (const [rad, ty, bulbs] of [[2.2, -2.5, 14], [1.65, -3.3, 10], [1.0, -4.0, 6]]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.09, 10, 28), giltMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ty;
      ch.add(ring);
      for (let i = 0; i < bulbs; i++) {
        const a = (i / bulbs) * Math.PI * 2;
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), crystalGlow);
        globe.position.set(Math.cos(a) * rad, ty + 0.16, Math.sin(a) * rad);
        ch.add(globe);
      }
    }
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), crystalGlow);
    finial.position.y = -4.55;
    ch.add(finial);
    const pLight = new THREE.PointLight(0xffebc2, 2.2, 34, 1.4);
    pLight.position.y = -3.4;
    ch.add(pLight);
    g.add(ch);
  }

  // North State Dais, Presidential Head Table & Gilded Emblem
  g.add(box(13.5, 0.36, 5.2, MAT.marble, 0, 1.15, -14.8));
  g.add(box(12.2, 0.06, 4.4, crimsonVelvet, 0, 1.36, -14.8, false, true));
  g.add(box(7.8, 0.85, 1.35, linenMat, 0, 1.82, -14.4));
  g.add(box(7.9, 0.14, 1.4, giltMat, 0, 2.22, -14.4));
  const emblem = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.18, 28), giltMat);
  emblem.rotation.x = Math.PI / 2;
  emblem.position.set(0, 7.6, -18.85);
  g.add(emblem);
  for (const fx of [-4.4, 4.4]) {
    const col = makeColumn(11.4, 0.38, MAT.whiteTrim, 'ionic');
    col.position.set(fx, 0.95, -18.2);
    g.add(col);
  }
  for (const [fx, fMat] of [[-5.6, MAT.usFlag], [5.6, MAT.presFlag]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.6, 8), giltMat);
    pole.position.set(fx, 3.15, -16.4);
    g.add(pole);
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), giltMat);
    fin.position.set(fx, 5.0, -16.4);
    g.add(fin);
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.8), fMat);
    banner.position.set(fx + (fx < 0 ? 0.52 : -0.52), 4.0, -16.3);
    g.add(banner);
  }

  // Formal Round State Banquet Tables along West & East bays
  for (const side of [-1, 1]) {
    for (const tz of [-6.5, 2.0, 10.5]) {
      const tx = side * 9.6;
      const tbl = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.85, 0.85, 20), linenMat);
      tbl.position.set(tx, 1.4, tz);
      g.add(tbl);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.86, 0.04, 6, 20), giltMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(tx, 1.82, tz);
      g.add(rim);
      const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.65, 10), giltMat);
      vase.position.set(tx, 2.15, tz);
      g.add(vase);
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf4e8d4, roughness: 0.8 }));
      bloom.position.set(tx, 2.58, tz);
      g.add(bloom);
      for (let c = 0; c < 8; c++) {
        const a = (c / 8) * Math.PI * 2;
        const chx = tx + Math.cos(a) * 2.3;
        const chz = tz + Math.sin(a) * 2.3;
        g.add(box(0.46, 0.46, 0.46, giltMat, chx, 1.2, chz, false, false));
        g.add(box(0.46, 0.56, 0.1, giltMat, chx + Math.cos(a) * 0.2, 1.65, chz + Math.sin(a) * 0.2, false, false));
      }
    }
  }

  addFloodLight(62, 15, -104, 0xffe9c7, 0, 110);
  addFloodLight(92, 15, -138, 0xffe9c7, 0, 110);
  return g;
}

// ---------------------------------------------------------------------------
// 2. THE DIAMOND: ORIGINAL 10-BY-10-MILE FEDERAL DISTRICT, POTOMAC RIVER
//    & ALL 40 REPLACEMENT BOUNDARY MARKERS
// ---------------------------------------------------------------------------
export function buildFederalDiamondAndMarkers(THREE, world, MAT, helpers) {
  const { box } = helpers;
  const g = new THREE.Group();
  world.add(g);

  // Previous drawing used a 660 m half-diagonal centered at z = 20. Scale that
  // sketch onto the real Diamond: 10 miles on each side, center at the origin.
  const cx = 0, cz = 0, R = DIAMOND_HALF_DIAGONAL_M;
  const S = R / 660;
  const mapX = (x) => x * S;
  const mapZ = (z) => (z - 20) * S;
  const verts = [
    { name: 'South Cornerstone (Jones Point)', code: 'S', x: cx, z: cz + R },
    { name: 'West Cornerstone (Virginia)', code: 'W', x: cx - R, z: cz },
    { name: 'North Cornerstone (Maryland)', code: 'N', x: cx, z: cz - R },
    { name: 'East Cornerstone (Maryland)', code: 'E', x: cx + R, z: cz },
  ];

  // Potomac River flowing NW past Lincoln Memorial & along East side of Jones Point
  const riverWest = [
    [-530, -820], [-450, -480], [-405, -220], [-380, 0],
    [-335, 160], [-245, 340], [-115, 510], [-10, 620],
    [22, 680], [32, 780], [45, 980],
  ].map(([x, z]) => [mapX(x), mapZ(z)]);
  const riverEast = [
    [165, 980], [148, 780], [136, 680], [92, 590],
    [-12, 460], [-145, 300], [-255, 140], [-306, 0],
    [-335, -220], [-380, -480], [-450, -820],
  ].map(([x, z]) => [mapX(x), mapZ(z)]);
  const rShape = new THREE.Shape();
  rShape.moveTo(riverWest[0][0], -riverWest[0][1]);
  for (let i = 1; i < riverWest.length; i++) rShape.lineTo(riverWest[i][0], -riverWest[i][1]);
  for (let i = 0; i < riverEast.length; i++) rShape.lineTo(riverEast[i][0], -riverEast[i][1]);
  rShape.closePath();

  const potomacMat = new THREE.MeshStandardMaterial({
    color: 0x6a7d72,
    roughness: 0.46,
    metalness: 0.06,
    transparent: true,
    opacity: 0.96,
  });
  const potomac = new THREE.Mesh(new THREE.ShapeGeometry(rShape), potomacMat);
  potomac.name = 'crude-potomac';
  potomac.rotation.x = -Math.PI / 2;
  potomac.position.y = 0.08;
  potomac.receiveShadow = true;
  g.add(potomac);

  // Returned Virginia Portion Overlay (Arlington & Alexandria reunited inside the Diamond)
  const vaShape = new THREE.Shape();
  const vaPts = [
    [0, 680], [-660, 20], [-428, -212], [-405, -220], [-380, 0],
    [-335, 160], [-245, 340], [-115, 510], [-10, 620], [16, 668],
  ].map(([x, z]) => [mapX(x), mapZ(z)]);
  vaShape.moveTo(vaPts[0][0], -vaPts[0][1]);
  for (let i = 1; i < vaPts.length; i++) vaShape.lineTo(vaPts[i][0], -vaPts[i][1]);
  vaShape.closePath();
  const vaOverlay = new THREE.Mesh(
    new THREE.ShapeGeometry(vaShape),
    new THREE.MeshStandardMaterial({ color: 0x1e3f6e, roughness: 0.85, transparent: true, opacity: 0.24 })
  );
  vaOverlay.name = 'virginia-wash';
  vaOverlay.rotation.x = -Math.PI / 2;
  vaOverlay.position.y = 0.055;
  vaOverlay.receiveShadow = true;
  g.add(vaOverlay);

  const vaLabelTex = makeSignTexture(
    THREE,
    'VIRGINIA PORTION RETURNED',
    'ARLINGTON & ALEXANDRIA · THE DIAMOND, 10 MILES A SIDE',
    'rgba(20,38,63,0.90)',
    '#f8f5ec',
    '#d4af37',
    1024,
    220
  );
  const vaLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(210, 46),
    new THREE.MeshBasicMaterial({ map: vaLabelTex, transparent: true })
  );
  vaLabel.rotation.x = -Math.PI / 2;
  vaLabel.position.set(mapX(-305), 0.35, mapZ(175));
  vaLabel.scale.set(S * 0.55, S * 0.55, 1);
  g.add(vaLabel);

  // Continuous Gold & Navy 40-Mile Federal Perimeter Border
  const navyCurbMat = new THREE.MeshStandardMaterial({ color: 0x14263f, roughness: 0.65, metalness: 0.15 });
  const goldLineMat = new THREE.MeshBasicMaterial({ color: 0xf0d36a });

  for (let s = 0; s < 4; s++) {
    const a = verts[s];
    const b = verts[(s + 1) % 4];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const fullLen = Math.hypot(dx, dz);
    const ux = dx / fullLen;
    const uz = dz / fullLen;
    // Leave the Jones Point civic plaza open at the south corner.
    const insetA = s === 0 ? 54 : 0;
    const insetB = s === 3 ? 54 : 0;
    const ax = a.x + ux * insetA;
    const az = a.z + uz * insetA;
    const bx = b.x - ux * insetB;
    const bz = b.z - uz * insetB;
    const len = Math.hypot(bx - ax, bz - az);
    const ang = Math.atan2(bx - ax, bz - az);
    const mx = (ax + bx) / 2;
    const mz = (az + bz) / 2;

    const curb = box(36, 1.2, len, navyCurbMat, mx, 0.6, mz, false, true);
    curb.rotation.y = ang;
    g.add(curb);
    const stripe = box(16, 1.6, len, goldLineMat, mx, 0.95, mz, false, false);
    stripe.rotation.y = ang;
    g.add(stripe);
  }

  const diamondOutline = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(verts.map((v) => new THREE.Vector3(v.x, 18, v.z))),
    new THREE.LineBasicMaterial({ color: 0xf0d36a })
  );
  g.add(diamondOutline);

  // All 40 Replacement Boundary Markers (4 cornerstones + 9 intermediate stones per side)
  const markers = [];
  const sideCodes = ['SW', 'NW', 'NE', 'SE'];
  const replacementStoneMat = new THREE.MeshStandardMaterial({ color: 0xe8e3d7, roughness: 0.52, metalness: 0.08 });

  function makeReplacementMarker(x, z, isCorner) {
    const mg = new THREE.Group();
    mg.position.set(x, 0, z);
    const sc = isCorner ? 1.55 : 1.15;

    const curb = new THREE.Mesh(new THREE.CylinderGeometry(3.2 * sc, 3.5 * sc, 0.35, 18), MAT.granite);
    curb.position.y = 0.175;
    mg.add(curb);
    mg.add(box(2.8 * sc, 0.55, 2.8 * sc, MAT.graniteDark, 0, 0.62, 0));
    mg.add(box(2.1 * sc, 0.55, 2.1 * sc, MAT.granite, 0, 1.15, 0));

    const shaftH = 6.2 * sc;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.68 * sc, 0.96 * sc, shaftH, 4), replacementStoneMat);
    shaft.rotation.y = Math.PI / 4;
    shaft.position.y = 1.42 + shaftH / 2;
    shaft.castShadow = true;
    mg.add(shaft);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.82 * sc, 0.84 * sc, 0.48 * sc, 4), navyCurbMat);
    band.rotation.y = Math.PI / 4;
    band.position.y = 1.42 + shaftH * 0.74;
    mg.add(band);

    const capH = 1.85 * sc;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.70 * sc, capH, 4), goldLineMat);
    cap.rotation.y = Math.PI / 4;
    cap.position.y = 1.42 + shaftH + capH / 2;
    mg.add(cap);
    return mg;
  }

  for (let s = 0; s < 4; s++) {
    const a = verts[s];
    const b = verts[(s + 1) % 4];
    for (let i = 0; i < 10; i++) {
      const t = i / 10;
      const mx = a.x + (b.x - a.x) * t;
      const mz = a.z + (b.z - a.z) * t;
      const isCorner = i === 0;
      const id = isCorner ? a.code : (sideCodes[s] + i);
      markers.push({ id, x: mx, z: mz, isCorner });
      if (!(s === 0 && i === 0)) {
        g.add(makeReplacementMarker(mx, mz, isCorner));
      }
    }
  }

  return { group: g, markers, vertices: verts };
}

function makeClapboardTexture(THREE) {
  const c = makeCanvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#f8f8f4';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 9) {
      g.fillStyle = y % 18 === 0 ? '#f3f1ea' : '#fbfaf6';
      g.fillRect(0, y, w, 8);
      g.fillStyle = 'rgba(168,164,154,0.45)';
      g.fillRect(0, y + 7, w, 2);
    }
  });
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRiverTexture(THREE) {
  const c = makeCanvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#6f7568';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const y = (i * 17) % h;
      g.strokeStyle = i % 3 === 0 ? 'rgba(154,148,122,0.3)' : 'rgba(78,86,72,0.32)';
      g.lineWidth = 1.4 + (i % 3);
      g.beginPath();
      g.moveTo(0, y);
      for (let x = 0; x <= w; x += 16) {
        g.lineTo(x, y + Math.sin((x + i * 11) * 0.08) * 3.4);
      }
      g.stroke();
    }
    for (let i = 0; i < 40; i++) {
      g.fillStyle = 'rgba(214,206,176,0.08)';
      g.fillRect((i * 47) % w, (i * 83) % h, 18, 2);
    }
  });
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMudTexture(THREE) {
  const c = makeCanvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#8d7a5c';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      g.fillStyle = i % 2 === 0 ? 'rgba(110,92,64,0.22)' : 'rgba(168,148,112,0.18)';
      g.beginPath();
      g.arc((i * 53) % w, (i * 97) % h, 3 + (i % 7), 0, Math.PI * 2);
      g.fill();
    }
  });
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---------------------------------------------------------------------------
// 3. JONES POINT CIVIC SETTING
//    New south marker of the Diamond in an open-air pavilion, with the
//    lighthouse set well inland. The 1794 stone is kept in the museum.
// ---------------------------------------------------------------------------
export function buildJonesPointReconstruction(THREE, world, MAT, helpers, anchor = DIAMOND_SOUTH) {
  const { box, makeColumn, makePediment, makeFlagpole, addLampPost, addFloodLight } = helpers;
  const g = new THREE.Group();
  g.position.set(anchor.x, 0, anchor.z);
  world.add(g);

  const clapboardMat = new THREE.MeshStandardMaterial({ map: makeClapboardTexture(THREE), roughness: 0.78 });
  const brickMat = new THREE.MeshStandardMaterial({ color: 0x8b3a2e, roughness: 0.88 });
  const shutterMat = new THREE.MeshStandardMaterial({ color: 0x1b3248, roughness: 0.72 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x2b333a, roughness: 0.7, metalness: 0.08 });
  const ironCapMat = new THREE.MeshStandardMaterial({ color: 0x1a1d20, roughness: 0.42, metalness: 0.55 });
  const copingMat = new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 0.78 });
  const mudMat = new THREE.MeshStandardMaterial({ map: makeMudTexture(THREE), roughness: 0.96 });
  const driftMat = new THREE.MeshStandardMaterial({ color: 0x8a8174, roughness: 0.94 });
  const driftDarkMat = new THREE.MeshStandardMaterial({ color: 0x5e564c, roughness: 0.95 });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x7d7a72, roughness: 0.92 });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x4f8a3c, roughness: 0.9 });
  const brushMat = new THREE.MeshStandardMaterial({ color: 0x3d6e34, roughness: 0.88 });
  const aquaticMat = new THREE.MeshStandardMaterial({ color: 0x5a9a48, roughness: 0.86 });
  const markerStoneMat = new THREE.MeshStandardMaterial({ color: 0xe8e3d7, roughness: 0.48, metalness: 0.06 });
  const sandstoneMat = new THREE.MeshStandardMaterial({
    map: makeWeatheredSandstoneTexture(THREE),
    roughness: 0.93,
  });
  const beaconGlow = new THREE.MeshStandardMaterial({
    color: 0xfff4d0,
    emissive: 0xffd27a,
    emissiveIntensity: 1.55,
    roughness: 0.12,
  });
  const riverTex = makeRiverTexture(THREE);
  const riverMat = new THREE.MeshBasicMaterial({
    color: 0x3f7f8c,
  });
  const foamMat = new THREE.MeshStandardMaterial({
    color: 0xd8d2c4,
    roughness: 0.7,
    transparent: true,
    opacity: 0.42,
  });

  function addInscription(parent, title, subtitle, w, h, x, y, z, rotY = 0) {
    const tex = makeSignTexture(THREE, title, subtitle, '#14263f', '#f7f2e4', '#d4af37', 1024, 280);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    parent.add(mesh);
    return mesh;
  }

  const stoneCanvas = document.createElement('canvas');
  stoneCanvas.width = 256;
  stoneCanvas.height = 256;
  const stoneCtx = stoneCanvas.getContext('2d');
  stoneCtx.fillStyle = '#d9d2c4';
  stoneCtx.fillRect(0, 0, 256, 256);
  stoneCtx.strokeStyle = 'rgba(120,112,98,0.35)';
  stoneCtx.lineWidth = 2;
  for (let y = 0; y <= 256; y += 32) {
    stoneCtx.beginPath();
    stoneCtx.moveTo(0, y);
    stoneCtx.lineTo(256, y);
    stoneCtx.stroke();
  }
  for (let row = 0; row < 8; row++) {
    const offset = row % 2 ? 16 : 0;
    for (let x = offset; x <= 256; x += 32) {
      stoneCtx.beginPath();
      stoneCtx.moveTo(x, row * 32);
      stoneCtx.lineTo(x, row * 32 + 32);
      stoneCtx.stroke();
    }
  }
  const stoneTex = new THREE.CanvasTexture(stoneCanvas);
  stoneTex.colorSpace = THREE.SRGBColorSpace;
  stoneTex.wrapS = THREE.RepeatWrapping;
  stoneTex.wrapT = THREE.RepeatWrapping;
  stoneTex.repeat.set(4, 3);
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.84 });

  // Finished lawn beds and a stone court, kept above the satellite detail plane.
  const lawnWest = box(16, 0.1, 28, MAT.lawn, -16.5, 0.3, -16, false, true);
  const lawnEast = box(16, 0.1, 28, MAT.lawn, 16.5, 0.3, -16, false, true);
  lawnWest.name = 'jones-point-lawn';
  lawnEast.name = 'jones-point-lawn';
  g.add(lawnWest);
  g.add(lawnEast);
  g.add(box(3.2, 0.12, 12, MAT.path, 0, 0.32, -12, false, true));
  g.add(box(10, 0.12, 3.2, MAT.path, 0, 0.32, -7.4, false, true));

  // Stone plaza, planted edges, and a low finished waterfront terrace
  g.add(box(18, 0.16, 15, stoneMat, 0, 0.34, -0.4, false, true));
  g.add(box(12, 0.08, 12, MAT.marble || stoneMat, 0, 0.44, 0, false, true));
  g.add(box(18.4, 0.28, 0.55, copingMat, 0, 0.42, 7.2, false, true));
  for (const [hx, hz] of [[-12, -8], [12, -8], [-12, 6], [12, 6]]) {
    const hedge = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.85, 1.1), MAT.boxwood || grassMat);
    hedge.position.set(hx, 0.62, hz);
    g.add(hedge);
  }
  for (const bx of [-8.5, 8.5]) {
    g.add(box(2.4, 0.42, 0.55, MAT.granite, bx, 0.48, -7.2, false, true));
  }

  // Open-air classical pavilion: roof on columns, marker outdoors and reachable
  const pav = new THREE.Group();
  g.add(pav);
  pav.add(box(9.6, 0.38, 9.6, MAT.granite, 0, 0.48, 0));
  pav.add(box(8.8, 0.12, 8.8, MAT.marble, 0, 0.72, 0, false, true));
  const colR = 0.32;
  const colH = 6.35;
  const colHalf = 3.55;
  for (const [cx, cz] of [
    [-colHalf, -colHalf], [colHalf, -colHalf],
    [-colHalf, colHalf], [colHalf, colHalf],
    [-colHalf, 0], [colHalf, 0],
  ]) {
    const col = makeColumn(colH, colR, MAT.whiteTrim, 'ionic');
    col.position.set(cx, 0.78, cz);
    pav.add(col);
  }
  pav.add(box(8.7, 0.42, 8.7, MAT.whiteTrim, 0, 7.28, 0));
  pav.add(box(9.05, 0.18, 9.05, MAT.gold, 0, 7.56, 0, false, false));
  const northPed = makePediment(8.9, 1.55, 0.42, MAT.whiteTrim);
  northPed.position.set(0, 7.62, -4.28);
  pav.add(northPed);
  const southPed = makePediment(8.9, 1.55, 0.42, MAT.whiteTrim);
  southPed.position.set(0, 7.62, 4.28);
  pav.add(southPed);
  const pavRoof = new THREE.Mesh(new THREE.ConeGeometry(6.35, 1.85, 4), MAT.slateRoof);
  pavRoof.rotation.y = Math.PI / 4;
  pavRoof.position.set(0, 8.55, 0);
  pavRoof.castShadow = true;
  pav.add(pavRoof);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), MAT.gold);
  finial.position.set(0, 9.55, 0);
  pav.add(finial);
  addInscription(pav, 'SOUTH CORNER OF THE DIAMOND', 'JONES POINT · APRIL 15, 1791', 5.6, 0.72, 0, 7.28, -4.42, Math.PI);
  addInscription(pav, 'SOUTH CORNER OF THE DIAMOND', 'JONES POINT · APRIL 15, 1791', 5.6, 0.72, 0, 7.28, 4.42, 0);

  // New classical south boundary marker, above ground at the true south corner
  const marker = new THREE.Group();
  marker.position.set(0, 0.78, 0);
  pav.add(marker);
  marker.add(box(3.15, 0.38, 3.15, MAT.graniteDark, 0, 0.19, 0));
  marker.add(box(2.45, 0.42, 2.45, MAT.granite, 0, 0.58, 0));
  marker.add(box(1.72, 3.55, 1.72, markerStoneMat, 0, 2.55, 0));
  marker.add(box(1.92, 0.2, 1.92, MAT.gold, 0, 4.42, 0, false, false));
  const markerCap = new THREE.Mesh(new THREE.ConeGeometry(1.05, 0.95, 4), MAT.gold);
  markerCap.rotation.y = Math.PI / 4;
  markerCap.position.set(0, 4.98, 0);
  marker.add(markerCap);
  addInscription(marker, 'SOUTH CORNER', '1791', 1.62, 1.28, 0, 2.9, 0.9, 0);
  addInscription(marker, 'SOUTH CORNER', '1791', 1.62, 1.28, 0, 2.9, -0.9, Math.PI);
  addInscription(marker, '1791', 'APRIL 15', 1.52, 0.92, 0.88, 2.7, 0, Math.PI / 2);
  addInscription(marker, '1791', 'APRIL 15', 1.52, 0.92, -0.88, 2.7, 0, -Math.PI / 2);

  const surveyCanvas = document.createElement('canvas');
  surveyCanvas.width = 512;
  surveyCanvas.height = 288;
  const sg = surveyCanvas.getContext('2d');
  sg.fillStyle = '#e7efe3';
  sg.fillRect(0, 0, 512, 288);
  sg.fillStyle = '#14263f';
  sg.fillRect(0, 0, 512, 46);
  sg.fillStyle = '#f7f2e4';
  sg.font = 'bold 22px Georgia, serif';
  sg.textAlign = 'center';
  sg.fillText('PROPOSED RADAR SURVEY', 256, 30);
  sg.strokeStyle = '#5c6b58';
  sg.lineWidth = 4;
  sg.beginPath();
  sg.moveTo(48, 92);
  sg.lineTo(464, 92);
  sg.stroke();
  sg.fillStyle = 'rgba(197,155,39,0.3)';
  sg.fillRect(48, 108, 416, 78);
  sg.strokeStyle = '#8a6a16';
  sg.setLineDash([8, 6]);
  for (let x = 68; x < 450; x += 24) {
    sg.beginPath();
    sg.moveTo(x, 114);
    sg.lineTo(x, 180);
    sg.stroke();
  }
  sg.setLineDash([]);
  sg.fillStyle = '#14263f';
  sg.font = '16px Georgia, serif';
  sg.fillText('Fence line · search without disturbing graves', 256, 214);
  sg.font = '14px system-ui, sans-serif';
  sg.fillStyle = '#4a5a6a';
  sg.fillText('Proposal only', 256, 242);
  const surveyTex = new THREE.CanvasTexture(surveyCanvas);
  surveyTex.colorSpace = THREE.SRGBColorSpace;
  const surveyBoard = new THREE.Group();
  surveyBoard.position.set(-14.6, 0, -6.2);
  g.add(surveyBoard);
  surveyBoard.add(box(0.12, 1.7, 0.12, MAT.graniteDark, -1.15, 0.85, 0));
  surveyBoard.add(box(0.12, 1.7, 0.12, MAT.graniteDark, 1.15, 0.85, 0));
  const surveyFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 1.4),
    new THREE.MeshBasicMaterial({ map: surveyTex })
  );
  surveyFace.position.set(0, 1.55, 0.02);
  surveyFace.rotation.y = Math.PI;
  surveyBoard.add(surveyFace);

  // 1855 lighthouse keeper's house, set well inland of the marker
  const lh = new THREE.Group();
  lh.position.set(11, 0, -52);
  g.add(lh);
  lh.add(box(12.4, 0.55, 8.6, MAT.granite, 0, 0.28, 0));
  lh.add(box(11.8, 5.5, 8.0, clapboardMat, 0, 3.3, 0));
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-4.35, 0);
  gableShape.lineTo(4.35, 0);
  gableShape.lineTo(0, 3.15);
  gableShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 12.3, bevelEnabled: false });
  roofGeo.translate(0, 0, -6.15);
  const lhRoof = new THREE.Mesh(roofGeo, roofMat);
  lhRoof.rotation.y = Math.PI / 2;
  lhRoof.position.set(0, 6.02, 0);
  lhRoof.castShadow = true;
  lh.add(lhRoof);
  lh.add(box(0.85, 2.6, 0.85, brickMat, -5.55, 7.55, 0));
  lh.add(box(0.85, 2.6, 0.85, brickMat, 5.55, 7.55, 0));
  lh.add(box(6.4, 0.18, 2.3, MAT.granite, 0, 0.62, 5.05));
  lh.add(box(6.6, 0.16, 2.5, roofMat, 0, 3.55, 5.05));
  for (const px of [-2.6, -0.9, 0.9, 2.6]) {
    lh.add(box(0.18, 2.75, 0.18, clapboardMat, px, 2.05, 6.05));
  }
  lh.add(box(1.15, 2.35, 0.1, MAT.whiteTrim, 0, 1.85, 4.06, false, false));
  for (const wx of [-3.7, 3.7]) {
    lh.add(box(1.15, 1.85, 0.1, MAT.windowGlass, wx, 3.35, 4.06, false, false));
    lh.add(box(0.28, 1.85, 0.08, shutterMat, wx - 0.78, 3.35, 4.08, false, false));
    lh.add(box(0.28, 1.85, 0.08, shutterMat, wx + 0.78, 3.35, 4.08, false, false));
    lh.add(box(1.15, 1.7, 0.1, MAT.windowGlass, wx, 5.15, 4.06, false, false));
    lh.add(box(0.28, 1.7, 0.08, shutterMat, wx - 0.78, 5.15, 4.08, false, false));
    lh.add(box(0.28, 1.7, 0.08, shutterMat, wx + 0.78, 5.15, 4.08, false, false));
  }
  const cupBase = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.15, 2.15), clapboardMat);
  cupBase.position.set(0, 9.55, 0);
  lh.add(cupBase);
  const cupGlass = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.35, 1.55), beaconGlow);
  cupGlass.position.set(0, 10.75, 0);
  lh.add(cupGlass);
  lh.add(box(1.85, 0.18, 1.85, ironCapMat, 0, 11.5, 0));
  const cupRoof = new THREE.Mesh(new THREE.ConeGeometry(1.25, 0.85, 4), ironCapMat);
  cupRoof.rotation.y = Math.PI / 4;
  cupRoof.position.set(0, 12.0, 0);
  lh.add(cupRoof);
  const lhLight = new THREE.PointLight(0xffdf8c, 1.8, 42, 1.4);
  lhLight.position.set(0, 10.75, 0);
  lh.add(lhLight);

  const shed = new THREE.Group();
  shed.position.set(23.5, 0, -56.4);
  g.add(shed);
  shed.add(box(4.6, 2.7, 3.6, clapboardMat, 0, 1.45, 0));
  const shedGable = new THREE.Shape();
  shedGable.moveTo(-1.95, 0);
  shedGable.lineTo(1.95, 0);
  shedGable.lineTo(0, 1.25);
  shedGable.closePath();
  const shedRoofGeo = new THREE.ExtrudeGeometry(shedGable, { depth: 4.9, bevelEnabled: false });
  shedRoofGeo.translate(0, 0, -2.45);
  const shedRoof = new THREE.Mesh(shedRoofGeo, roofMat);
  shedRoof.rotation.y = Math.PI / 2;
  shedRoof.position.set(0, 2.78, 0);
  shed.add(shedRoof);

  function addTree(x, z, s = 1) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * s, 0.32 * s, 3.4 * s, 8), MAT.bark);
    trunk.position.set(x, 1.7 * s, z);
    trunk.castShadow = true;
    g.add(trunk);
    const crown = new THREE.Mesh(new THREE.SphereGeometry(2.3 * s, 10, 8), MAT.foliage1);
    crown.position.set(x, 4.3 * s, z);
    crown.castShadow = true;
    g.add(crown);
  }
  addTree(-24, -18, 1.15);
  addTree(-28, -34, 1.05);
  addTree(26, -20, 1.15);
  addTree(30, -38, 0.95);
  addTree(-20, -46, 1.1);
  addTree(-16, -64, 1.0);
  addTree(28, -66, 1.05);

  // Shoreline: muddy bank, driftwood, brush, and aquatic grass
  g.add(box(86, 0.18, 8.4, mudMat, 2, 0.08, 16.6, false, true));
  for (let i = 0; i < 26; i++) {
    const rx = -36 + (i * 2.7) + ((i * 13) % 5) * 0.18;
    const rz = 14.8 + ((i * 7) % 5) * 0.55;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38 + (i % 4) * 0.12, 0), rockMat);
    rock.position.set(rx, 0.28, rz);
    rock.rotation.set(i * 0.4, i * 0.7, i * 0.2);
    rock.castShadow = true;
    g.add(rock);
  }
  const logs = [
    [-22, 17.1, 2.8, 0.4], [-15.4, 17.8, 3.4, -0.3], [-8.2, 16.5, 2.2, 0.8],
    [6.5, 17.4, 3.8, 0.15], [13.2, 16.8, 2.6, -0.55], [20.8, 17.6, 3.1, 0.35],
    [27.4, 16.3, 2.4, -0.2], [-28.5, 16.1, 2.0, 1.1], [10.2, 18.6, 1.8, 0.6],
    [-3.4, 19.0, 2.5, -0.9], [16.6, 18.8, 2.1, 0.25],
  ];
  for (const [lx, lz, len, yaw] of logs) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, len, 7), lx % 2 === 0 ? driftMat : driftDarkMat);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = yaw;
    log.position.set(lx, 0.28, lz);
    log.castShadow = true;
    g.add(log);
  }
  for (let i = 0; i < 14; i++) {
    const gx = -34 + i * 5.2;
    if (Math.abs(gx) < 8) continue;
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.85 + (i % 3) * 0.18, 8, 6), i % 2 ? brushMat : grassMat);
    bush.scale.set(1.15, 0.72, 1);
    bush.position.set(gx, 0.55, 13.8 + (i % 2) * 0.4);
    g.add(bush);
  }
  for (let i = 0; i < 22; i++) {
    const ax = -32 + i * 2.9;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.15 + (i % 4) * 0.18, 5), aquaticMat);
    blade.position.set(ax, 0.55, 19.1 + (i % 3) * 0.35);
    g.add(blade);
  }

  const waterGeo = new THREE.PlaneGeometry(520, 380, 36, 28);
  waterGeo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(waterGeo, riverMat);
  water.name = 'jones-point-water';
  water.position.set(20, 0.02, 198);
  g.add(water);
  const waterPos = waterGeo.attributes.position;
  const waterBase = waterPos.array.slice();
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(82, 1.6), foamMat);
  foam.name = 'jones-point-foam';
  foam.rotation.x = -Math.PI / 2;
  foam.position.set(2, 0.2, 20.2);
  g.add(foam);

  const harbor = new THREE.Group();
  harbor.name = 'jones-point-harbor';
  harbor.position.set(168, 0, 268);
  g.add(harbor);
  const harborMats = [
    new THREE.MeshStandardMaterial({ color: 0xcfc8bb, roughness: 0.7 }),
    new THREE.MeshStandardMaterial({ color: 0x8d97a3, roughness: 0.62 }),
    new THREE.MeshStandardMaterial({ color: 0xb7c0c8, roughness: 0.58 }),
    new THREE.MeshStandardMaterial({ color: 0xd8d2c6, roughness: 0.66 }),
  ];
  const blocks = [
    [-42, 10, 16, 18], [-22, 14, 18, 22], [-4, 18, 20, 16], [16, 12, 14, 20],
    [34, 22, 18, 18], [54, 11, 16, 14], [70, 16, 20, 16], [-58, 8, 14, 12],
  ];
  for (let i = 0; i < blocks.length; i++) {
    const [hx, hh, hw, hd] = blocks[i];
    harbor.add(box(hw, hh, hd, harborMats[i % harborMats.length], hx, hh / 2, (i % 3) * 6 - 6, false, true));
  }
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(9.5, 0.45, 8, 24), MAT.whiteTrim);
  wheel.position.set(-48, 12, 8);
  harbor.add(wheel);
  for (let i = 0; i < 8; i++) {
    const spoke = box(0.18, 18.4, 0.18, MAT.whiteTrim, -48, 12, 8, false, false);
    spoke.rotation.z = (i / 8) * Math.PI;
    harbor.add(spoke);
  }

  const bridge = new THREE.Group();
  bridge.name = 'jones-point-bridge';
  bridge.position.set(10, 0, 250);
  g.add(bridge);
  const conc = new THREE.MeshStandardMaterial({ color: 0xd8d4cc, roughness: 0.78 });
  const concDark = new THREE.MeshStandardMaterial({ color: 0xc2bdb4, roughness: 0.82 });
  bridge.add(box(210, 1.6, 18, conc, 0, 18.4, 0, true, true));
  bridge.add(box(210, 0.7, 18.6, concDark, 0, 19.5, 0, false, true));
  for (let i = 0; i < 8; i++) {
    const px = -84 + i * 24;
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.6, 18.2, 16), conc);
    pier.scale.set(1.15, 1, 0.72);
    pier.position.set(px, 9.1, 0);
    pier.castShadow = true;
    bridge.add(pier);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(10.4, 1.15, 8, 18, Math.PI), conc);
    arch.rotation.y = Math.PI / 2;
    arch.position.set(px + 12, 8.2, 0);
    bridge.add(arch);
  }

  makeFlagpole(anchor.x - 16, 0, anchor.z - 18, 12, 2.8, 1.55, MAT.usFlag);
  addLampPost(anchor.x - 18, anchor.z - 20);
  addLampPost(anchor.x + 18, anchor.z - 20);
  addFloodLight(anchor.x, 10, anchor.z - 6, 0xffe8c2, 0, 70);

  g.userData.tick = (t) => {
    riverTex.offset.x = (t * 0.018) % 1;
    riverTex.offset.y = (t * 0.012) % 1;
    for (let i = 0; i < waterPos.count; i++) {
      const x = waterBase[i * 3];
      const z = waterBase[i * 3 + 2];
      waterPos.array[i * 3 + 1] =
        Math.sin(x * 0.11 + t * 1.7) * 0.11 +
        Math.sin(z * 0.16 + t * 1.35) * 0.08 +
        Math.sin((x + z) * 0.07 + t * 2.1) * 0.05;
    }
    waterPos.needsUpdate = true;
    foam.position.z = 20.2 + Math.sin(t * 1.4) * 0.18;
    foam.material.opacity = 0.3 + Math.sin(t * 2.2) * 0.1;
  };
  return g;
}

// ---------------------------------------------------------------------------
// 4. WALKABLE BOUNDARY MARKER MUSEUM (HOUSING THE 1791-1792 ORIGINALS)
//    Sited on the Jones Point civic promenade, just north of the south corner
// ---------------------------------------------------------------------------
export function buildBoundaryMarkerMuseum(THREE, world, MAT, helpers, anchor = DIAMOND_SOUTH) {
  const { box, makeColumn, makePediment, addFloodLight } = helpers;
  const g = new THREE.Group();
  g.position.set(anchor.x - 62, 0, anchor.z - 40);
  world.add(g);

  const W = 30;
  const D = 22;
  const H = 10.2;

  const weatheredStoneMat = new THREE.MeshStandardMaterial({
    map: makeWeatheredSandstoneTexture(THREE),
    roughness: 0.92,
    metalness: 0.02,
  });
  const galleryFloorMat = new THREE.MeshStandardMaterial({ color: 0xeeeae0, roughness: 0.35, metalness: 0.06 });
  const navyBorderMat = new THREE.MeshStandardMaterial({ color: 0x14263f, roughness: 0.5 });
  const vitrineGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdff2ff,
    transparent: true,
    opacity: 0.24,
    roughness: 0.06,
    metalness: 0.12,
  });

  g.add(box(W + 3.6, 0.9, D + 3.6, MAT.granite, 0, 0.45, 0));
  g.add(box(W - 1.2, 0.1, D - 1.2, galleryFloorMat, 0, 0.92, 0, false, true));
  g.add(box(5.4, 0.11, D - 4.0, navyBorderMat, 0, 0.93, 0, false, true));
  g.add(box(4.8, 0.12, D - 4.6, galleryFloorMat, 0, 0.935, 0, false, true));

  const t = 0.85;
  g.add(box(W, H, t, MAT.whiteHouse, 0, 0.9 + H / 2, -D / 2 + t / 2));
  g.add(box(t, H, D, MAT.whiteHouse, -W / 2 + t / 2, 0.9 + H / 2, 0));
  g.add(box(t, H, D, MAT.whiteHouse, W / 2 - t / 2, 0.9 + H / 2, 0));
  g.add(box(12.2, H, t, MAT.whiteHouse, -8.9, 0.9 + H / 2, D / 2 - t / 2));
  g.add(box(12.2, H, t, MAT.whiteHouse, 8.9, 0.9 + H / 2, D / 2 - t / 2));
  g.add(box(5.8, 3.6, t, MAT.whiteHouse, 0, 0.9 + H - 1.8, D / 2 - t / 2));
  g.add(box(6.2, 0.45, 1.1, MAT.gold, 0, 7.55, D / 2 - t / 2));

  for (const wz of [-5.5, 0, 5.5]) {
    g.add(box(0.2, 4.2, 2.2, MAT.windowGlass, -W / 2 - 0.05, 5.4, wz, false, false));
    g.add(box(0.2, 4.2, 2.2, MAT.windowGlass, W / 2 + 0.05, 5.4, wz, false, false));
  }
  for (const wx of [-9.5, 9.5]) {
    g.add(box(2.4, 4.2, 0.2, MAT.windowGlass, wx, 5.4, D / 2 + 0.05, false, false));
  }

  g.add(box(W + 1.6, 1.0, D + 1.6, MAT.whiteTrim, 0, 0.9 + H + 0.5, 0));
  g.add(box(W - 0.8, 0.5, 7.5, MAT.whiteTrim, 0, 0.9 + H - 0.3, -7.2));
  g.add(box(W - 0.8, 0.5, 7.5, MAT.whiteTrim, 0, 0.9 + H - 0.3, 7.2));
  g.add(box(9.5, 0.5, 7.5, MAT.whiteTrim, -10.0, 0.9 + H - 0.3, 0));
  g.add(box(9.5, 0.5, 7.5, MAT.whiteTrim, 10.0, 0.9 + H - 0.3, 0));
  g.add(box(11.4, 0.45, 7.4, MAT.bronze, 0, 0.9 + H + 0.6, 0));
  g.add(box(10.8, 0.14, 6.8, vitrineGlassMat, 0, 0.9 + H + 0.95, 0, false, false));
  for (let sx = -4; sx <= 4; sx += 2) {
    g.add(box(0.14, 0.35, 7.0, MAT.bronze, sx, 0.9 + H + 0.95, 0));
  }

  g.add(box(18.5, 0.9, 5.8, MAT.granite, 0, 0.45, D / 2 + 2.8));
  for (let s = 0; s < 4; s++) {
    g.add(box(12 + s * 0.8, 0.22, 1.0, MAT.marble, 0, 0.11 + (3 - s) * 0.22, D / 2 + 5.8 + s * 0.85));
  }
  for (let i = 0; i < 6; i++) {
    const col = makeColumn(8.8, 0.38, MAT.whiteTrim, 'ionic');
    col.position.set(-7.5 + i * 3.0, 0.9, D / 2 + 4.8);
    g.add(col);
  }
  g.add(box(19.0, 1.0, 6.0, MAT.whiteTrim, 0, 10.2, D / 2 + 2.7));
  const musPed = makePediment(19.0, 3.0, 1.0, MAT.whiteTrim);
  musPed.position.set(0, 10.7, D / 2 + 5.3);
  g.add(musPed);

  const extSignTex = makeSignTexture(
    THREE,
    'BOUNDARY MARKER MUSEUM',
    'HISTORIC 1791–1792 ORIGINAL FEDERAL DISTRICT STONES',
    '#14263f',
    '#f9f6ee',
    '#d4af37',
    1024,
    220
  );
  const extSign = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 2.2), new THREE.MeshBasicMaterial({ map: extSignTex }));
  extSign.position.set(0, 10.2, D / 2 + 5.75);
  g.add(extSign);

  // Interior Ionic Colonnade
  for (const side of [-1, 1]) {
    for (const cz of [-6.0, 0, 6.0]) {
      const ic = makeColumn(8.6, 0.32, MAT.whiteTrim, 'ionic');
      ic.position.set(side * 5.8, 0.95, cz);
      g.add(ic);
    }
  }

  function addOriginalStoneVitrine(x, z, scale = 1.0, tilt = 0.03, labelText = 'ORIGINAL 1791 STONE', subText = 'AQUIA CREEK SANDSTONE') {
    const vg = new THREE.Group();
    vg.position.set(x, 0.96, z);
    vg.add(box(1.9 * scale, 0.95, 1.9 * scale, MAT.graniteDark, 0, 0.475, 0));
    vg.add(box(1.65 * scale, 0.14, 1.65 * scale, MAT.bronze, 0, 0.98, 0));
    const stoneH = 1.85 * scale;
    const origStone = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * scale, 0.42 * scale, stoneH, 4), weatheredStoneMat);
    origStone.rotation.y = Math.PI / 4;
    origStone.rotation.z = tilt;
    origStone.position.y = 1.05 + stoneH / 2;
    vg.add(origStone);
    const wornTop = new THREE.Mesh(new THREE.SphereGeometry(0.34 * scale, 8, 6), weatheredStoneMat);
    wornTop.scale.set(1, 0.55, 1);
    wornTop.position.set(-Math.sin(tilt) * stoneH * 0.5, 1.05 + stoneH, 0);
    vg.add(wornTop);
    const vH = 2.55 * scale;
    const vW = 1.62 * scale;
    vg.add(box(vW, vH, vW, vitrineGlassMat, 0, 1.05 + vH / 2, 0, false, false));
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        vg.add(box(0.06, vH, 0.06, MAT.bronze, sx * vW / 2, 1.05 + vH / 2, sz * vW / 2));
      }
    }
    vg.add(box(vW + 0.08, 0.08, vW + 0.08, MAT.bronze, 0, 1.05 + vH, 0));
    const pTex = makeSignTexture(THREE, labelText, subText, '#14263f', '#f7f2e4', '#d4af37', 512, 140);
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.35 * scale, 0.38 * scale), new THREE.MeshBasicMaterial({ map: pTex }));
    plaque.position.set(0, 0.52, (1.9 * scale) / 2 + 0.02);
    vg.add(plaque);
    g.add(vg);
  }

  // Centerpiece: Original 1791 South Cornerstone from Jones Point
  addOriginalStoneVitrine(0, 0.2, 1.38, 0.04, '1794 REPLACEMENT CORNERSTONE', 'SECOND SOUTH BOUNDARY STONE');

  // Flanking Conservation Vitrines (Original 1791-1792 Stones from SW, NW, NE, SE lines)
  const westStones = [
    [-10.2, -6.5, 'ORIGINAL SW-1 (1791)', 'ALEXANDRIA LINE · VA'],
    [-10.2, -2.2, 'ORIGINAL SW-5 (1791)', 'VIRGINIA LINE · VA'],
    [-10.2, 2.2,  'ORIGINAL WEST CORNER', 'FALLS CHURCH APEX · VA'],
    [-10.2, 6.5,  'ORIGINAL NW-4 (1791)', 'ARLINGTON LINE · VA'],
  ];
  const eastStones = [
    [10.2, -6.5, 'ORIGINAL NORTH CORNER', '1792 SURVEY APEX · MD'],
    [10.2, -2.2, 'ORIGINAL NE-3 (1792)',  'MARYLAND LINE · MD'],
    [10.2, 2.2,  'ORIGINAL EAST CORNER',  '1792 SURVEY APEX · MD'],
    [10.2, 6.5,  'ORIGINAL SE-6 (1792)',  'POTOMAC LINE · MD'],
  ];
  for (const [vx, vz, t1, t2] of westStones) addOriginalStoneVitrine(vx, vz, 0.92, -0.03, t1, t2);
  for (const [vx, vz, t1, t2] of eastStones) addOriginalStoneVitrine(vx, vz, 0.92, 0.03, t1, t2);

  // 3 Interpretive Wall Panels along North Exhibition Wall (Strictly Civic & Geodetic History)
  const panel1 = makeMuseumPanelTexture(THREE, '1791 FEDERAL SURVEY', [
    'Authorized by President',
    'George Washington under',
    'the Residence Act of 1790.',
    '',
    'Major Andrew Ellicott &',
    'astronomer Benjamin',
    'Banneker surveyed the',
    'exact 10-mile-square',
    'called the Diamond,',
    'across MD & VA.',
  ]);
  const panel2 = makeMuseumPanelTexture(THREE, '40 ORIGINAL STONES', [
    'Quarried from Aquia Creek',
    'sandstone (1791–1792).',
    'Conserved indoors while',
    '40 new granite replacements',
    'mark the 40-mile border.',
  ], true);
  const panel3 = makeMuseumPanelTexture(THREE, 'VIRGINIA RETURNED', [
    'In 1846, Alexandria &',
    'Arlington (31 sq mi) were',
    'retroceded to Virginia.',
    '',
    'This civic plan restores',
    'the full 100-sq-mi Diamond',
    'across both banks of the',
    'Potomac River. The weathered',
    'stone in this museum is the',
    '1794 replacement cornerstone.',
  ]);

  for (const [px, pTex] of [[-7.2, panel1], [0, panel2], [7.2, panel3]]) {
    g.add(box(5.4, 6.6, 0.18, MAT.bronze, px, 4.9, -D / 2 + 1.05));
    const board = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 6.2), new THREE.MeshBasicMaterial({ map: pTex }));
    board.position.set(px, 4.9, -D / 2 + 1.16);
    g.add(board);
  }

  const mLight1 = new THREE.PointLight(0xfff4dd, 2.4, 32, 1.3);
  mLight1.position.set(0, 8.6, 0);
  g.add(mLight1);
  const mLight2 = new THREE.PointLight(0xfff0d4, 1.4, 24, 1.4);
  mLight2.position.set(-9, 7.6, 0);
  g.add(mLight2);
  const mLight3 = new THREE.PointLight(0xfff0d4, 1.4, 24, 1.4);
  mLight3.position.set(9, 7.6, 0);
  g.add(mLight3);

  addFloodLight(anchor.x - 62, 12, anchor.z - 40, 0xffe9c7, 0, 90);
  return g;
}