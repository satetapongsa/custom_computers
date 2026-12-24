import * as THREE from 'three';
import { Builder, cbox, disc, extr, poly, rrect, circHole, plane, unitBox, rng, revolve } from '../core/builder.js';
import { plastic, metal, brush, paint, label, pcbMat, gold, dark, rubber, isLight, ink, shade, chrome } from '../core/materials.js';
import { ledMat } from '../core/led.js';
import { BOARD_SIZE, BOARD_STYLES } from '../data/board.js';
import { textTexture } from '../core/textures.js';

/* จุดอ้างอิงบนบอร์ด: วัดจากมุมบนซ้าย x ไปขวา y ลงล่าง */
export function boardAnchors(form) {
  const itx = form === 'ITX';
  const [W, H] = BOARD_SIZE[form];
  const dx = form === 'E-ATX' ? 8 : 0;
  return {
    W, H, cpu: itx ? [84, 74] : [118 + dx, 84], dimm: itx ? [146, 155.5] : [177 + dx, 186.4 + dx, 195.8 + dx, 205.2 + dx], dimmY: itx ? 76 : 84,
    pcie: itx ? 161 : 180, atx24: [W - 7, itx ? 90 : 122], eps: [itx ? 40 : 66, 5], m2: itx ? [84, 136] : [112 + dx, 158],
  };
}

export function buildBoard(board) {
  const S = { ...BOARD_STYLES[board.style], ...board.tint }, A = boardAnchors(board.form), { W, H } = A, B = new Builder(), r = rng(board.name.length * 7), itx = board.form === 'ITX', lite = isLight(S.hs);
  const put = (g, m, x, y, z, o = {}) => B.add(g, m, { p: [x, -y, z], ...o });
  const box = (m, x, y, z, w, h, d, b = 0.6) => put(cbox(w, h, d, b), m, x + w / 2, y + h / 2, z + d / 2);
  const hs = paint(S.hs, 0.42), hs2 = brush(S.ac, 0.45), pl = plastic('#0f1012'), sil = chrome(), led = ledMat('board'), hasLed = (k) => S.led.includes(k);
  // แผ่นวงจร
  const holes = itx ? [[6, 6], [163, 6], [6, 163], [163, 163]] : [[6, 10], [6, 166], [6, H - 12], [162, 10], [162, 166], [162, H - 12], [W - 8, 10], [W - 8, 166]];
  const sh = rrect(W, H, 2, W / 2, -H / 2); for (const [x, y] of holes) sh.holes.push(circHole(2, x, -y));
  B.add(extr(sh, 1.6, 0.2, 8), plastic(shade(S.pcb, 0.9), 0.5));
  put(plane(W - 0.6, H - 0.6), pcbMat(S.pcb, W, H), W / 2, H / 2, 1.65);
  for (const [x, y] of holes) { put(revolve([[4, 0], [4, 0.3], [2, 0.3]], 16), sil, x, y, 1.6); put(disc(3, 2, 0.8, 12), sil, x, y, 1.8); }

  // ซ็อกเก็ตซีพียู
  const [cx, cy] = A.cpu, am = board.socket.startsWith('AM');
  put(extr((() => { const s = rrect(am ? 58 : 56, am ? 56 : 70, 4); s.holes.push(rrect(41, am ? 41 : 47, 1.5, 0, 0, THREE.Path)); return s; })(), 4.4, 0.7), metal('#a9adb3', 0.34), cx, cy, 1.6);
  put(cbox(43, am ? 43 : 48, 1.2, 0.3), plastic('#1b1b1c'), cx, cy, 2.2);
  put(plane(38, am ? 38 : 44), gold(), cx, cy, 2.9);
  box(metal('#8e9299', 0.3), cx + 29, cy - 27, 3, 2, 56, 2, 0.8);
  for (const s of [-1, 1]) for (const t of [-1, 1]) put(disc(3.4, 5.5, 0.8, 12), sil, cx + s * 38, cy + t * (am ? 27 : 38), 1.6);
  // โช้กและคาปาซิเตอร์รอบซ็อกเก็ต
  const choke = plastic('#26282b', 0.7), cap = metal('#c8cbd0', 0.25);
  const n = itx ? 6 : 9;
  for (let i = 0; i < n; i++) { box(choke, cx - 52, cy - 46 + i * 10.4, 1.6, 9, 9, 7); if (i % 2 === 0) { put(disc(2.9, 8, 0.8, 12), cap, cx - 38, cy - 42 + i * 10.4, 1.6); } }
  for (let i = 0; i < 7; i++) { box(choke, cx - 34 + i * 10.4, cy - 52, 1.6, 9, 9, 7); if (i % 2) put(disc(2.9, 8, 0.8, 12), cap, cx - 30 + i * 10.4, cy - 39, 1.6); }

  // ฮีตซิงก์ภาคจ่ายไฟ ฝาครอบพอร์ตหลัง
  const ioH = itx ? 118 : 162, vx = cx - 74;
  const tb = (g, m, x, y, z, o) => put(g, m, x, y, z, o);
  const cut = S.cut;
  const ioPts = { slash: [[0, 0], [vx + 12, 0], [vx + 18, -18], [vx + 18, -ioH * 0.58], [vx - 6, -ioH * 0.74], [vx - 6, -ioH + 10], [vx - 18, -ioH], [0, -ioH]], round: [[0, 0], [vx + 16, 0], [vx + 16, -ioH * 0.8], [vx + 2, -ioH], [0, -ioH]], block: [[0, 0], [vx + 16, 0], [vx + 16, -ioH * 0.66], [vx + 2, -ioH * 0.72], [vx + 2, -ioH], [0, -ioH]], gear: [[0, 0], [vx + 16, 0], [vx + 16, -30], [vx + 8, -40], [vx + 8, -70], [vx + 16, -80], [vx + 16, -ioH * 0.68], [vx, -ioH], [0, -ioH]], cover: [[0, 0], [vx + 16, 0], [vx + 16, -ioH], [0, -ioH]] }[cut];
  B.add(extr(poly(ioPts), 36, 2.4), hs, { p: [2, -4, 1.6] });
  B.add(extr(poly(ioPts.map(([x, y]) => [x * 0.62 + 2, y * 0.9 - 7])), 2.2, 0.8), hs2, { p: [4, -4, 36.8] });
  // ร่องเฉียงบนฝาครอบ
  for (let i = 0; i < 6; i++) B.add(cbox(vx * 0.8, 1.3, 1.6, 0.3), dark(), { p: [vx * 0.5, -(ioH * 0.62) - i * 5.5, 39], r: [0, 0, cut === 'slash' ? 0.6 : 0] });
  const lt = textTexture(S.text, { size: 96 });
  const lw = Math.min(ioH * 0.42, 20 * lt.userData.ratio);
  const lMat = hasLed('io') ? ledMat('board', 'strip', { map: lt, gain: 1.9 }) : label(S.text, ink(S.ac)).mat;
  B.add(plane(lw, lw / lt.userData.ratio), lMat, { p: [vx * 0.36 + 4, -ioH * 0.32, 39.6], r: [0, 0, Math.PI / 2], led: 'x' });
  if (hasLed('io')) { B.add(cbox(2, ioH * 0.52, 1.6, 0.5), led, { p: [vx + 6, -ioH * 0.33, 38], led: 'y' }); if (cut === 'slash') for (let i = 0; i < 3; i++) B.add(cbox(1.6, 24, 1.4, 0.4), led, { p: [vx * 0.4 + i * 6, -ioH * 0.86, 38], r: [0, 0, -0.6], led: i / 3 }); }
  // บล็อกบน
  const tx0 = vx + 22, tx1 = itx ? cx + 44 : cx + 46;
  B.add(extr(poly([[tx0, 0], [tx1, 0], [tx1, -18], [tx1 - 8, -27], [tx0, -27]]), 32, 2), hs, { p: [0, -4, 1.6] });
  for (let i = 0; i < 5; i++) B.add(cbox(tx1 - tx0 - 14, 1.4, 5, 0.3), dark(), { p: [(tx0 + tx1) / 2, -9 - i * 4, 31.6] });
  B.add(extr(poly([[tx0 + 6, 0], [tx0 + 44, 0], [tx0 + 34, -14], [tx0 + 6, -14]]), 1.6, 0.6), hs2, { p: [0, -8, 34] });
  B.add(new THREE.CylinderGeometry(2.6, 2.6, 60, 10), metal('#b8734a', 0.3), { p: [vx + 26, -34, 12], r: [0, 0, 0.8] });

  // สล็อตแรม
  const dm = plastic(lite ? '#d9dbdf' : '#141517', 0.42), arm = brush('#c4c8ce', 0.35);
  A.dimm.forEach((x, i) => {
    box(dm, x - 3.4, A.dimmY - 70, 1.6, 6.8, 140, 6.5, 0.8);
    box(dark(), x - 0.9, A.dimmY - 66, 7.6, 1.8, 132, 0.7, 0.2);
    if (S.cut === 'slash' && i % 2) for (const s of [-1, 1]) box(arm, x + (s > 0 ? 3.3 : -3.9), A.dimmY - 68, 1.6, 0.6, 136, 6.2, 0.2);
    for (const s of [-1, 1]) box(dm, x - 3, A.dimmY + s * 72 - 3.5, 1.6, 6, 7, 13, 1.2);
  });
  // ขั้ว 24 พิน และ EPS
  const conn = (x, y, nx, ny) => { box(pl, x - nx * 2.1 - 1, y - ny * 2.1 - 1, 1.6, nx * 4.2 + 2, ny * 4.2 + 2, 12, 0.6); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) box(dark(), x + (i - nx / 2) * 4.2 + 0.6, y + (j - ny / 2) * 4.2 + 0.6, 13.4, 3, 3, 0.5, 0.1); };
  conn(A.atx24[0], A.atx24[1], 2, 12); conn(A.eps[0] + 14, 6, 4, 2); if (!itx) conn(A.eps[0] + 34, 6, 4, 2);

  // สล็อต PCIe เสริมเกราะโลหะ
  const slot = (y, long = 89, metalArm = true) => { box(metalArm ? arm : pl, 45, y - 4, 1.6, long, 8, 11, 0.8); box(dark(), 47, y - 1, 12.2, long - 4, 2, 0.6, 0.2); box(pl, 45 + long, y - 4.5, 1.6, 9, 9, 8, 1.2); };
  slot(A.pcie); if (!itx) { slot(A.pcie + 41, 89, false); if (H > 260) slot(A.pcie + 82, 89, false); }
  // ฮีตซิงก์ M.2 และชิปเซ็ต
  const cover = (x, y, w, h, z = 9) => { B.add(extr(rrect(w, h, 2.5, x + w / 2, -y - h / 2), z, 1, 5), hs, { p: [0, 0, 1.6] }); for (let i = 0; i < 4; i++) box(dark(), x + w - 26 + i * 5, y + 4, z + 1.2, 1.4, h - 8, 0.8, 0.2); put(disc(2.4, 1, 0.3, 10), sil, x + 6, y + h / 2, z + 1.3); };
  if (!itx) {
    cover(56, A.pcie + 9, 100, 25); if (H > 260) cover(56, A.pcie + 50, 100, 25); 
    const x0 = 166, x1 = W - 8, y0 = A.pcie + 24, y1 = H - 14, cc = cut === 'slash' ? [[x0 + 14, -y0], [x1, -y0], [x1, -y1 + 16], [x1 - 14, -y1], [x0, -y1], [x0, -y0 - 18]] : [[x0, -y0], [x1, -y0], [x1, -y1], [x0, -y1]];
    B.add(extr(poly(cc), 13, 1.6), hs, { p: [0, 0, 1.6] });
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, cw = x1 - x0;
    B.add(extr(poly(cut === 'slash' ? [[-cw * 0.1, 18], [cw * 0.42, 18], [cw * 0.2, -16], [-cw * 0.38, -16]] : [[-cw * 0.4, 14], [cw * 0.4, 14], [cw * 0.4, -14], [-cw * 0.4, -14]]), 1.8, 0.6), hs2, { p: [mx, -my, 14] });
    for (let i = 0; i < 7; i++) B.add(cbox(cw * 0.7, 1, 0.8, 0.2), dark(), { p: [mx, -y1 + 6 + i * 3, 14.5] });
    if (cut === 'gear') for (let i = 0; i < 12; i++) B.add(cbox(6, 5, 3, 0.8), hs2, { p: [mx + Math.cos(i * Math.PI / 6) * 22, -my + Math.sin(i * Math.PI / 6) * 22, 15], r: [0, 0, i * Math.PI / 6] });
    const w2 = Math.min(cw * 0.66, 13 * lt.userData.ratio);
    B.add(plane(w2, w2 / lt.userData.ratio), hasLed('chip') ? ledMat('board', 'strip', { map: lt, gain: 1.9 }) : label(S.text, ink(S.ac)).mat, { p: [mx, -my, 16.2], led: 'x' });
    if (hasLed('chip')) B.add(cbox(cw * 0.7, 2, 1.4, 0.5), led, { p: [mx, -y0 - 6, 14.6], led: 'x' });
  }
  if (hasLed('edge')) B.add(cbox(2.4, 70, 2.4, 0.6), led, { p: [W - 0.6, -(H - 50), 0.8], led: 'y' });
  // แบตเตอรี่ เสียง SATA หัวต่อ
  if (!itx) { put(disc(10, 3.6, 0.8, 24), sil, 150, A.pcie + 38 + (H > 260 ? 0 : 22), 1.6); }
  const by = itx ? 122 : A.pcie + 14;
  for (let i = 0; i < (itx ? 3 : 7); i++) put(disc(3.2, 10, 0.8, 14), i % 2 ? gold() : metal('#2b2c2f', 0.4), 14 + (i % 2) * 13, by + i * 13, 1.6);
  if (!itx) { box(metal('#33353a', 0.35), 18, by + 40, 1.6, 12, 12, 3); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) box(pl, W - 6, A.pcie + 2 + j * 16 + i * 7.6, 1.6, 9, 6.4, 13 - i * 0.1); }
  for (let i = 0; i < (itx ? 3 : 9); i++) { const x = 22 + i * 22, w = 8 + (i % 3) * 4; box(i % 4 === 1 ? plastic('#e6e7ea') : pl, x, H - 8, 1.6, w, 5.4, 7.5, 0.4); for (let k = 0; k < w / 2.6 - 1; k++) box(gold(), x + 1.6 + k * 2.6, H - 6, 6, 0.7, 0.7, 4.4, 0.1); }
  if (!itx) { box(plastic('#26282c'), W - 26, 20, 1.6, 15, 9, 3); const q = label('A9', '#ff5a36', { size: 60 }); put(plane(8, 8 / q.ratio), q.mat, W - 18.5, 24.5, 5.1); box(paint('#8d2128'), W - 25, 34, 1.6, 6, 6, 3.4, 1); box(paint('#3a3d43'), W - 15, 34, 1.6, 6, 6, 3.4, 1); }
  // ชิ้นส่วนจิ๋ว
  const smd = [plastic('#b9a47c', 0.6), plastic('#17181a', 0.5), metal('#b9bcc2', 0.4)];
  for (let i = 0; i < 260; i++) { const x = 8 + r() * (W - 18), y = 12 + r() * (H - 26), k = r() * 3 | 0, w = 1 + r() * 2.2; put(unitBox, smd[k], x, y, 2.1, { s: r() < 0.5 ? [w, w * 0.55, 0.9] : [w * 0.55, w, 0.9] }); }
  for (let i = 0; i < 12; i++) { const x = 20 + r() * (W - 50), y = 20 + r() * (H - 50), w = 4 + r() * 6; put(cbox(w, w, 1.4, 0.2), pl, x, y, 2.3); }

  // พอร์ตด้านหลังเครื่อง หันออกทาง -x
  const back = (m, y, z, h, d, dep = 3) => B.add(cbox(dep, h, d, 0.5), m, { p: [-5.5, -y, z] });
  back(paint(shade(S.hs, 0.8)), 4 + ioH / 2, 22, ioH, 44, 2.4);
  const jack = (y, z, h, d, inner = '#0b0c0e') => { back(sil, y, z, h, d, 5.2); back(plastic(inner, 0.5), y, z, h - 1.6, d - 1.6, 5.6); };
  let y = 14; const step = ioH / (itx ? 9.4 : 10.6);
  for (let i = 0; i < 9; i++) {
    if (i === 0) { for (const z of [12, 32]) { B.add(new THREE.CylinderGeometry(3, 3, 10, 12), gold(), { p: [-10, -y, z], r: [0, 0, Math.PI / 2] }); } }
    else if (i === 3) { jack(y + 2, 14, 13, 16); jack(y + 2, 33, 9, 3.6); }
    else if (i === 7 && !itx) { for (const z of [10, 21, 32]) { B.add(new THREE.CylinderGeometry(4, 4, 5, 14), plastic(['#5fbf6a', '#4a8fd8', '#d8736b'][(z - 10) / 11]), { p: [-7, -y, z], r: [0, 0, Math.PI / 2] }); B.add(new THREE.CylinderGeometry(1.8, 1.8, 5.4, 10), dark(), { p: [-7, -y, z], r: [0, 0, Math.PI / 2] }); } }
    else for (const z of [13, 31]) { jack(y, z, 6.4, 14); back(plastic(i % 2 ? '#b3262c' : '#2456a8'), y - 1, z, 2, 10, 5.9); }
    y += step;
  }
  const g = B.build('board');
  return { group: g, anchors: A };
}

/* ซีพียู: ฝาโลหะพิมพ์ชื่อรุ่นจริง */
export function buildCpu(cpu) {
  const B = new Builder(), am5 = cpu.socket === 'AM5', am4 = cpu.socket === 'AM4', m = metal('#c3c6cb', 0.3);
  const w = am5 || am4 ? 40 : 37.5, h = am5 || am4 ? 40 : 45;
  B.add(cbox(w, h, 1.3, 0.2), plastic('#1c3a2c', 0.5), { p: [0, 0, 0.6] });
  if (am5) {
    const pts = []; const k = 18.6, a = 12.5, b = 6, d = 3.6;
    const side = [[-k, a], [-k, k], [-a, k], [-a + 1, k - d], [-b, k - d], [-b + 1, k], [b - 1, k], [b, k - d], [a - 1, k - d], [a, k]];
    for (let q = 0; q < 4; q++) { const c = Math.cos(-q * Math.PI / 2), s = Math.sin(-q * Math.PI / 2); for (const [x, y] of side.slice(q ? 2 : 2)) pts.push([x * c - y * s, x * s + y * c]); pts.push([k * c - k * s, k * s + k * c]); }
    B.add(extr(poly(pts), 3, 0.4), m, { p: [0, 0, 1.2] });
    for (let i = 0; i < 26; i++) { const a2 = i / 26 * 6.283; B.add(unitBox, plastic('#b59b6a'), { p: [Math.cos(a2) * 18.7, Math.sin(a2) * 18.7, 1.5], s: [1.4, 0.8, 0.8] }); }
  } else if (am4) B.add(extr(rrect(37, 37, 3), 3, 0.5, 5), m, { p: [0, 0, 1.2] });
  else { B.add(extr(rrect(33, 41, 2), 1, 0.2, 4), m, { p: [0, 0, 1.2] }); B.add(extr(rrect(27.5, 37, 2.2), 2.6, 0.4, 4), m, { p: [0, 0, 1.8] }); }
  const lines = cpu.brand === 'AMD' ? ['AMD', cpu.name.replace(/^(Ryzen \d) (.*)$/, '$1|$2').split('|')[0].toUpperCase(), cpu.name.replace(/^Ryzen \d /, '').replace(' Dual Edition', '')] : ['intel', ...(cpu.name.startsWith('Core Ultra') ? ['CORE ULTRA ' + cpu.name.split(' ')[2], cpu.name.split(' ').slice(3).join(' ')] : [cpu.name.split('-')[0].toUpperCase(), cpu.name.split('-')[1]])];
  const l = label(lines, '#3b3d42', { size: 80, weight: 600 }), lh = Math.min(20, 25 / l.ratio);
  B.add(plane(lh * l.ratio, lh), l.mat, { p: [0, 2, 4.6] });
  const s = label([`${cpu.cores}C/${cpu.threads}T  ${cpu.boost.toFixed(1)}GHz`, cpu.socket], '#55585e', { size: 40, weight: 500 }), sh = Math.min(6, 22 / s.ratio);
  B.add(plane(sh * s.ratio, sh), s.mat, { p: [0, -12, 4.6] });
  B.add(poly3(), gold(), { p: [-w / 2 + 3, -h / 2 + 3, 1.4] });
  return { group: B.build('cpu') };
}
const poly3 = () => extr(poly([[0, 0], [2.6, 0], [0, 2.6]]), 0.2, 0);
