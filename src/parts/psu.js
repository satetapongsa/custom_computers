import * as THREE from 'three';
import { Builder, cbox, disc, plane, extr, rrect, circHole, bladesGeo, poly, unitBox } from '../core/builder.js';
import { paint, plastic, metal, label, ink, dark, chrome, isLight, brush, screenMat, shade } from '../core/materials.js';
import { ledMat } from '../core/led.js';
import { grille } from './fan.js';
import { lcdTexture } from '../core/lcd.js';

/* เพาเวอร์: ลึกตาม x (ปลั๊กอยู่ -x), สูงตาม y, กว้างตาม z ศูนย์กลางที่จุดกำเนิด ด้านป้ายหัน +z */
export function buildPsu(psu, watt) {
  const D = 160, H = 86, W = 150, B = new Builder(), m = paint(psu.body, 0.5), ac = brush(psu.accent, 0.4);
  const s = rrect(D, H, 2); B.add(extr(s, 2, 0.6), m, { p: [0, 0, W / 2 - 2] }); B.add(extr(rrect(D, H, 2), 2, 0.6), m, { p: [0, 0, -W / 2] });
  B.add(cbox(D, 1.6, W - 2, 0.3), m, { p: [0, H / 2 - 0.8, 0] }); B.add(cbox(1.6, H - 2, W - 2, 0.3), m, { p: [D / 2 - 0.8, 0, 0] }); B.add(cbox(1.6, H - 2, W - 2, 0.3), m, { p: [-D / 2 + 0.8, 0, 0] });
  const bot = rrect(D, W, 2); bot.holes.push(circHole(63)); B.add(extr(bot, 1.6, 0.3, 24), m, { p: [0, -H / 2 + 1.6, 0], r: [Math.PI / 2, 0, 0] });
  B.at([0, -H / 2 + 1, 0], [Math.PI / 2, 0, 0], (b) => grille(b, 62, dark(), 0));
  B.add(bladesGeo({ hub: 20, tip: 60, count: 7, depth: 16, fill: 0.9 }), plastic('#1d1e21'), { p: [0, -H / 2 + 14, 0], r: [Math.PI / 2, 0, 0] });
  // ฝั่งปลั๊ก: ตะแกรงลม ช่องเสียบ สวิตช์
  const L = [0, -Math.PI / 2, 0];
  B.at([-D / 2 - 0.4, 0, 0], L, (b) => {
    for (let i = 0; i < 17; i++) for (let j = 0; j < 9; j++) { const x = -66 + i * 6.2 + (j % 2) * 3.1, y = -33 + j * 8; if (x > 30) continue; b.add(new THREE.CircleGeometry(2.7, 6), dark(), { p: [x, y, 0.1] }); }
    b.add(cbox(30, 24, 3, 2), plastic('#0d0e10'), { p: [52, 16, 0.6] }); b.add(cbox(24, 17, 3, 2), dark(), { p: [52, 16, 1.2] }); for (const [x, y] of [[-6, -2], [6, -2], [0, 4]]) b.add(cbox(1.8, 5, 3, 0.3), chrome(), { p: [52 + x, 16 + y, 2] });
    b.add(cbox(22, 15, 3, 1), plastic('#0d0e10'), { p: [52, -18, 0.6] }); b.add(cbox(17, 10, 4, 1.4), plastic('#191a1d'), { p: [52, -18, 1.4], r: [0, 0.12, 0] }); const q = label('I  O', '#fff', { size: 40 }); b.add(plane(8, 8 / q.ratio), q.mat, { p: [52, -18, 3.9] });
    for (const [x, y] of [[-70, 38], [70, 38], [-70, -38], [70, -38]]) b.add(disc(3.4, 1.6, 0.5, 6), metal('#2a2b2e', 0.4), { p: [x, y, 0] });
  });
  // ฝั่งขั้วสายถอดได้
  B.at([D / 2 + 0.2, 0, 0], [0, Math.PI / 2, 0], (b) => { for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { b.add(cbox(19, 10, 5, 0.6), plastic('#0f1012'), { p: [-56 + i * 22, 18 - j * 22, 1] }); for (let k = 0; k < 8; k++) b.add(unitBox, dark(), { p: [-56 + i * 22 + (k % 4 - 1.5) * 4.2, 18 - j * 22 + (k < 4 ? 2.2 : -2.2), 3.6], s: [3, 3, 0.3] }); } });
  // ป้ายข้าง
  for (const f of [1, -1]) B.at([0, 0, f * (W / 2 + 0.05)], [0, f > 0 ? 0 : Math.PI, 0], (b) => {
    if (psu.grille === 'slash') b.add(extr(poly([[-78, -41], [-20, -41], [18, 41], [-78, 41]]), 1, 0.4), plastic(shade(psu.body, isLight(psu.body) ? 0.9 : 1.5), 0.4), { p: [0, 0, 0] }); else b.add(cbox(D - 8, 3, 0.8, 0.2), ac, { p: [0, -34, 0.2] });
    const t = label(psu.brand.toUpperCase(), ink(psu.body), { size: 80 }), w = Math.min(84, 17 * t.ratio); b.add(plane(w, w / t.ratio), t.mat, { p: [-74 + w / 2, 14, 1.3] });
    const n = label(psu.name.toUpperCase(), ink(psu.body), { size: 56, weight: 500 }), nw = Math.min(86, 8 * n.ratio); b.add(plane(nw, nw / n.ratio), n.mat, { p: [-74 + nw / 2, -5, 1.3] });
    const ww = label(`${watt}W`, psu.accent, { size: 90 }); b.add(plane(24 * ww.ratio, 24), ww.mat, { p: [72 - 12 * ww.ratio, psu.oled ? -22 : 10, 1.3] });
    const rr = label(psu.rate.toUpperCase(), ink(psu.body), { size: 44, weight: 500 }); b.add(plane(6 * rr.ratio, 6), rr.mat, { p: [-74 + 3 * rr.ratio, -22, 1.3] });
    if (psu.oled) { b.add(cbox(42, 34, 2, 1), plastic('#08090b'), { p: [48, 14, 0.6] }); b.add(plane(28, 28), screenMat(lcdTexture), { p: [48, 14, 1.8] }); }
    if (psu.rgb) b.add(cbox(D - 10, 2.6, 1.8, 0.6), ledMat('psu'), { p: [0, 37, 0.7], led: 'x' });
  });
  return { group: B.build('psu'), D, H, W };
}
/* M.2 */
export function buildSsd(ssd, size) {
  const B = new Builder(), L = 80, W = 22;
  B.add(cbox(L, W, 1, 0.1), plastic('#0d0e10'), { p: [0, 0, 3] }); B.add(cbox(L - 2, W + 3, 5, 0.8), paint(ssd.body, 0.4), { p: [2, 0, 6] });
  for (let i = 0; i < 5; i++) B.add(cbox(L - 6, 1.1, 1.8, 0.3), dark(), { p: [2, (i - 2) * 4.6, 8] });
  B.add(cbox(L - 8, W - 3, 1.2, 0.4), brush(ssd.body === '#17181b' ? '#24262a' : ssd.body, 0.4), { p: [2, 0, 9] }); B.add(cbox(3, W - 3, 1.5, 0.3), paint(ssd.accent, 0.4), { p: [-32, 0, 9.1] });
  const t = label(`${ssd.brand} ${ssd.name}`.toUpperCase(), '#eceef1', { size: 60 }), w = Math.min(60, 6.4 * t.ratio); B.add(plane(w, w / t.ratio), t.mat, { p: [-28 + w / 2, 3.4, 9.9] });
  const s = label(`${size} NVMe`, ssd.accent, { size: 50, weight: 600 }); B.add(plane(5 * s.ratio, 5), s.mat, { p: [-28 + 2.5 * s.ratio, -4.4, 9.9] });
  B.add(disc(2.4, 2, 0.4, 10), chrome(), { p: [L / 2 + 1, 0, 3] });
  return { group: B.build('ssd') };
}
