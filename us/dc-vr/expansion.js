// Washington, D.C. VR Architectural Expansion Module
// 1. New Classical White House State Ballroom (East Wing exterior & walkable interior)
// 2. The Diamond: the original 10-by-10-mile federal district (100 square miles)
// 3. All 40 D.C. Boundary Marker Replacements (4 cornerstones + 36 intermediate stones)
// 4. Planned Reconstruction of Jones Point & South Boundary Marker + Restored Lighthouse
// 5. Walkable Boundary Marker Museum (Housing the Historic 1791-1792 Originals)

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
    color: 0x26628c,
    roughness: 0.16,
    metalness: 0.34,
    transparent: true,
    opacity: 0.92,
  });
  const potomac = new THREE.Mesh(new THREE.ShapeGeometry(rShape), potomacMat);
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
  const goldLineMat = new THREE.MeshStandardMaterial({
    color: 0xd9b343,
    emissive: 0x8f6f18,
    emissiveIntensity: 0.32,
    roughness: 0.32,
    metalness: 0.78,
  });

  for (let s = 0; s < 4; s++) {
    const a = verts[s];
    const b = verts[(s + 1) % 4];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    const ang = Math.atan2(dx, dz);
    const mx = (a.x + b.x) / 2;
    const mz = (a.z + b.z) / 2;

    const curb = box(18, 0.8, len, navyCurbMat, mx, 0.4, mz, false, true);
    curb.rotation.y = ang;
    g.add(curb);
    const stripe = box(8, 1.05, len, goldLineMat, mx, 0.55, mz, false, false);
    stripe.rotation.y = ang;
    g.add(stripe);
  }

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

// ---------------------------------------------------------------------------
// 3. PLANNED RECONSTRUCTION OF JONES POINT & SOUTH BOUNDARY MARKER
//    + RESTORED HISTORIC JONES POINT LIGHTHOUSE (south corner of the Diamond)
// ---------------------------------------------------------------------------
export function buildJonesPointReconstruction(THREE, world, MAT, helpers) {
  const { box, makeColumn, makeFlagpole, addLampPost, addFloodLight } = helpers;
  const g = new THREE.Group();
  g.position.set(DIAMOND_SOUTH.x, 0, DIAMOND_SOUTH.z);
  world.add(g);

  const navyMat = new THREE.MeshStandardMaterial({ color: 0x14263f, roughness: 0.6 });
  const brickMat = new THREE.MeshStandardMaterial({ color: 0x8b3a2e, roughness: 0.85 });
  const shutterMat = new THREE.MeshStandardMaterial({ color: 0x1f4232, roughness: 0.8 });
  const beaconGlow = new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: 0xffd97d,
    emissiveIntensity: 1.8,
    roughness: 0.1,
  });

  // Classical Riverfront Plaza & Terraced Limestone Seawall
  const seawallLower = new THREE.Mesh(new THREE.CylinderGeometry(36, 38, 1.4, 36), MAT.graniteDark);
  seawallLower.position.set(0, 0.35, 0);
  seawallLower.receiveShadow = true;
  g.add(seawallLower);

  const plazaDeck = new THREE.Mesh(new THREE.CylinderGeometry(33, 34, 0.8, 36), MAT.granite);
  plazaDeck.position.set(0, 1.15, 0);
  plazaDeck.receiveShadow = true;
  g.add(plazaDeck);

  const innerPave = new THREE.Mesh(new THREE.CylinderGeometry(20, 20, 0.08, 36), MAT.marble);
  innerPave.position.set(0, 1.56, 0);
  innerPave.receiveShadow = true;
  g.add(innerPave);

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    if (a > 3.55 && a < 4.55) continue;
    const px = Math.cos(a) * 31.8;
    const pz = Math.sin(a) * 31.8;
    g.add(box(0.85, 1.35, 0.85, MAT.whiteTrim, px, 2.2, pz));
    const na = ((i + 1) / 24) * Math.PI * 2;
    if (!(na > 3.55 && na < 4.55)) {
      const nx = Math.cos(na) * 31.8;
      const nz = Math.sin(na) * 31.8;
      const len = Math.hypot(nx - px, nz - pz);
      const rail = box(0.35, 0.25, len, MAT.whiteTrim, (px + nx) / 2, 2.65, (pz + nz) / 2);
      rail.rotation.y = Math.atan2(nx - px, nz - pz);
      g.add(rail);
      const wall = box(0.28, 0.78, len, MAT.granite, (px + nx) / 2, 2.05, (pz + nz) / 2);
      wall.rotation.y = Math.atan2(nx - px, nz - pz);
      g.add(wall);
    }
  }

  // Granite civic promenade linking Jones Point Plaza to the Boundary Marker Museum
  const prom = box(10, 0.35, 62, MAT.granite, -24, 0.2, -24, false, true);
  prom.rotation.y = Math.PI / 4;
  g.add(prom);

  // Reconstructed South Boundary Cornerstone Rotunda Pavilion
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(new THREE.CylinderGeometry(10.8 - s * 0.85, 11.1 - s * 0.85, 0.34, 32), MAT.marble);
    step.position.y = 1.72 + s * 0.34;
    step.receiveShadow = true;
    g.add(step);
  }
  const compassRing = new THREE.Mesh(new THREE.RingGeometry(4.2, 4.9, 32), MAT.gold);
  compassRing.rotation.x = -Math.PI / 2;
  compassRing.position.y = 2.6;
  g.add(compassRing);

  const colR = 8.4;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const col = makeColumn(7.4, 0.42, MAT.whiteTrim, 'ionic');
    col.position.set(Math.cos(a) * colR, 2.55, Math.sin(a) * colR);
    g.add(col);
  }
  const entab = new THREE.Mesh(new THREE.TorusGeometry(colR, 0.72, 12, 40), MAT.whiteTrim);
  entab.rotation.x = Math.PI / 2;
  entab.position.y = 10.35;
  g.add(entab);
  const goldFrieze = new THREE.Mesh(new THREE.TorusGeometry(colR + 0.55, 0.14, 8, 40), MAT.gold);
  goldFrieze.rotation.x = Math.PI / 2;
  goldFrieze.position.y = 10.35;
  g.add(goldFrieze);
  const cupola = new THREE.Mesh(
    new THREE.SphereGeometry(colR + 0.3, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.42),
    MAT.whiteTrim
  );
  cupola.scale.set(1, 0.55, 1);
  cupola.position.y = 10.7;
  g.add(cupola);
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.0, 12), MAT.gold);
  finial.position.y = 15.6;
  g.add(finial);

  // Reconstructed South Boundary Cornerstone centerpiece
  g.add(box(3.4, 0.65, 3.4, MAT.graniteDark, 0, 2.88, 0));
  g.add(box(2.5, 0.6, 2.5, navyMat, 0, 3.48, 0));
  const southShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.78, 4.0, 4), MAT.marble);
  southShaft.rotation.y = Math.PI / 4;
  southShaft.position.y = 5.75;
  southShaft.castShadow = true;
  g.add(southShaft);
  const southCap = new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.15, 4), MAT.gold);
  southCap.rotation.y = Math.PI / 4;
  southCap.position.y = 8.32;
  g.add(southCap);

  const jpSignTex = makeSignTexture(
    THREE,
    'SOUTH BOUNDARY CORNERSTONE',
    'JONES POINT · 1791 FEDERAL DISTRICT APEX · RECONSTRUCTED',
    '#14263f',
    '#faf6ec',
    '#d4af37',
    1024,
    240
  );
  const jpSign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.05), new THREE.MeshBasicMaterial({ map: jpSignTex }));
  jpSign.position.set(0, 3.5, 1.9);
  g.add(jpSign);

  // Restored Historic Jones Point Lighthouse
  const lh = new THREE.Group();
  lh.position.set(20.5, 1.55, -10.5);
  lh.rotation.y = -0.35;
  g.add(lh);

  lh.add(box(11.4, 0.9, 8.8, MAT.granite, 0, 0.45, 0));
  lh.add(box(10.8, 4.6, 8.2, MAT.whiteTrim, 0, 3.2, 0));
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-4.6, 0);
  gableShape.lineTo(4.6, 0);
  gableShape.lineTo(0, 3.6);
  gableShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 11.4, bevelEnabled: false });
  roofGeo.translate(0, 0, -5.7);
  const lhRoof = new THREE.Mesh(roofGeo, MAT.slateRoof);
  lhRoof.rotation.y = Math.PI / 2;
  lhRoof.position.set(0, 5.45, 0);
  lhRoof.castShadow = true;
  lh.add(lhRoof);
  lh.add(box(0.95, 3.2, 0.95, brickMat, -3.4, 8.2, -1.5));
  lh.add(box(5.4, 0.35, 2.2, MAT.granite, 0, 0.72, 5.0));
  lh.add(box(5.6, 0.32, 2.4, MAT.slateRoof, 0, 3.65, 5.0));
  for (const px of [-2.3, -0.8, 0.8, 2.3]) {
    lh.add(box(0.22, 2.8, 0.22, MAT.whiteTrim, px, 2.2, 5.9));
  }
  for (const wx of [-3.4, 3.4]) {
    for (const wz of [4.15, -4.15]) {
      lh.add(box(1.3, 2.0, 0.14, MAT.windowGlass, wx, 3.2, wz, false, false));
      lh.add(box(0.36, 2.0, 0.16, shutterMat, wx - 0.85, 3.2, wz, false, false));
      lh.add(box(0.36, 2.0, 0.16, shutterMat, wx + 0.85, 3.2, wz, false, false));
    }
  }
  const cupBase = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.45, 1.4, 8), MAT.whiteTrim);
  cupBase.position.set(0, 9.2, 0);
  lh.add(cupBase);
  const cupGlass = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 1.5, 8), beaconGlow);
  cupGlass.position.set(0, 10.6, 0);
  lh.add(cupGlass);
  const cupRoof = new THREE.Mesh(new THREE.ConeGeometry(1.45, 1.35, 8), MAT.iron);
  cupRoof.position.set(0, 12.0, 0);
  lh.add(cupRoof);
  const lhLight = new THREE.PointLight(0xffdf8c, 2.0, 48, 1.4);
  lhLight.position.set(0, 10.6, 0);
  lh.add(lhLight);

  makeFlagpole(-18, 1.55, 698, 15, 3.4, 1.85, MAT.usFlag);
  makeFlagpole(18, 1.55, 698, 15, 3.4, 1.85, MAT.usFlag);
  for (const [lx, lz] of [[-14, 672], [14, 672], [-14, 696], [14, 696], [-24, 658], [-8, 654]]) {
    addLampPost(lx, lz);
  }
  addFloodLight(0, 15, 698, 0xffe8c2, 0, 110);
  addFloodLight(18, 14, 668, 0xffe8c2, 0, 90);
  return g;
}

// ---------------------------------------------------------------------------
// 4. WALKABLE BOUNDARY MARKER MUSEUM (HOUSING THE 1791-1792 ORIGINALS)
//    Sited on the Jones Point civic promenade, just north of the south corner
// ---------------------------------------------------------------------------
export function buildBoundaryMarkerMuseum(THREE, world, MAT, helpers) {
  const { box, makeColumn, makePediment, addFloodLight } = helpers;
  const g = new THREE.Group();
  g.position.set(-44, 0, DIAMOND_SOUTH.z - 48);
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
  addOriginalStoneVitrine(0, 0.2, 1.38, 0.04, 'ORIGINAL 1791 SOUTH CORNERSTONE', 'JONES POINT · CONSERVED ORIGINAL');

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
    'Potomac River, with Jones',
    'Point reconstructed as the',
    'South Cornerstone plaza.',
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

  addFloodLight(-44, 12, 654, 0xffe9c7, 0, 90);
  return g;
}