import * as THREE from 'three';
import { Builder, cbox, disc, extr, poly, rrect, plane, tube, dispose, rng } from '../core/builder.js';
import { calm, plastic, metal, brush, dark, rubber, carbon, label, ink, isLight, shade, clipShadow, paint, glow } from '../core/materials.js';
import { ledMat, zones, clips } from '../core/led.js';
import { blob } from '../core/textures.js';
import { MONITORS, MICE, PADS, DESKS, DESK_H, screenSize, byId } from '../data/index.js';
import { computeSetup } from './setup-layout.js';
import { shaderScreen, isShader, specTexture, imageTexture, padTexture } from './screens.js';
import { buildMouse } from './mouse.js';
import { buildAppleDisplay } from './mac.js';
import { buildKeyboard, buildWire, LIFT } from './keyboard.js';
import { kbSpec } from './kb-layout.js';
import { TypeScreen } from './type-screen.js';
import { deskWood } from '../scenes/props.js';

const UP = [-Math.PI / 2, 0, 0], sh = { o: null, floor: null };
const shade0 = () => (sh.o ||= clipShadow('desk', 0.7)), shadeF = () => (sh.floor ||= (() => { const m = clipShadow('pc', 0.7); m.onBeforeCompile = () => {}; m.customProgramCacheKey = () => 'flr'; return m; })());
const shadow = (B, w, d, p, m = shade0()) => B.add(plane(w * 1.5, d * 1.5), m, { p, r: UP });

/* กล่องลบมุมที่แบ่งช่วงตามแนวนอน เพื่อดัดโค้งได้ */
function slab(w, h, d, b, seg) {
  const x = w / 2, y = h / 2, z = d / 2, ring = (k) => [[y - k, z], [y, z - k], [y, -z + k], [y - k, -z], [-y + k, -z], [-y, -z + k], [-y, z - k], [-y + k, z]], inn = [[y - b, z - b], [y - b, z - b], [y - b, -z + b], [y - b, -z + b], [-y + b, -z + b], [-y + b, -z + b], [-y + b, z - b], [-y + b, z - b]];
  const R = ring(b), S = [[-x, inn], ...Array.from({ length: seg + 1 }, (_, i) => [-x + b + (w - 2 * b) * i / seg, R]), [x, inn]], pos = [], nor = [], idx = [];
  const A = new THREE.Vector3(), C = new THREE.Vector3();
  const quad = (p) => { A.set(p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]); C.set(p[3][0] - p[1][0], p[3][1] - p[1][1], p[3][2] - p[1][2]); const n = A.cross(C); if (n.lengthSq() < 1e-6) return; n.normalize(); const k = pos.length / 3; for (const q of p) { pos.push(...q); nor.push(n.x, n.y, n.z); } idx.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < 8; j++) { const e = (j + 1) % 8, [x0, r0] = S[i], [x1, r1] = S[i + 1]; quad([[x1, ...r1[j]], [x0, ...r0[j]], [x0, ...r0[e]], [x1, ...r1[e]]]); }
  for (const [X, s] of [[-x, -1], [x, 1]]) { const c = [[X, y - b, z - b], [X, y - b, -z + b], [X, -y + b, -z + b], [X, -y + b, z - b]]; quad(s > 0 ? c.reverse() : c); if (nor.at(-3) * s < 0) { const n = nor.length; for (let i = n - 12; i < n; i++) nor[i] *= -1; idx.push(...idx.splice(-6).reverse()); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); g.setIndex(idx); return g;
}
/* ดัดเรขาคณิตรอบแกนตั้งด้วยรัศมีของจอโค้ง */
function bend(g, R, dz = 0) {
  g.translate(0, 0, dz); if (!R) return g; const P = g.attributes.position, N = g.attributes.normal;
  for (let i = 0; i < P.count; i++) { const a = P.getX(i) / R, r = R - P.getZ(i), c = Math.cos(a), s = Math.sin(a), nx = N.getX(i), nz = N.getZ(i); P.setXYZ(i, r * s, P.getY(i), R - r * c); N.setXYZ(i, nx * c - nz * s, N.getY(i), nx * s + nz * c); }
  return g;
}

/* จุดกำเนิดอยู่กลางหน้าจอ ฐานอยู่ที่ -(118 + ครึ่งความสูงจอ) */
function buildMonitor(m, { color, arm, back, smat, bar, halo }) {
  const B = new Builder(), [w, h] = screenSize(m), body = color || m.body, lite = isLight(body), pl = plastic(calm(body, 0.62), 0.5), pl2 = plastic(lite ? shade(body, 0.86) : shade(body, 1.5), 0.5), mt = metal(lite ? '#8f949d' : '#2b2d32', 0.36), ac = brush(m.accent, 0.42), led = ledMat('desk'), R = m.r, seg = R ? 28 : 1, gnd = -(118 + h / 2), chin = 12;
  // ตัวจอบาง ขอบดำ แล้วค่อยเป็นภาพ
  const T = m.oled ? 9 : 14; B.add(bend(slab(w + 14, h + 10 + chin, T, 2.2, seg), R, -T / 2 - 1.8), pl, { p: [0, -(chin - 5) / 2, 0] }); B.add(bend(new THREE.PlaneGeometry(w + 8, h + 8, seg, 1), R, -0.9), dark(), { p: [0, 0, 0] });
  B.add(bend(new THREE.PlaneGeometry(w, h, R ? 48 : 1, 1), R, 0.05), smat);
  const lb = label(m.brand.toUpperCase(), ink(body), { size: 64 }); B.add(plane(6 * lb.ratio, 6), lb.mat, { p: [0, -h / 2 - 9.6, -1.5] }); B.add(cbox(5, 1.2, 1.2, 0.3), ledMat('desk', 'strip', { gain: 0.9 }), { p: [w / 2 - 22, -h / 2 - 9.6, -1.5 + (R ? (w / 2) ** 2 / 2 / R : 0)], led: 0.4 });
  // โคมแขวนขอบบน และไฟฟุ้งหลังจอ
  if (bar) { const y = h / 2 + 16, l = Math.min(460, w * 0.72); B.add(new THREE.CapsuleGeometry(8, l, 6, 18), metal(lite ? '#c9ccd2' : '#26282d', 0.35), { p: [0, y, 14], r: [0, 0, Math.PI / 2] }); B.add(cbox(l * 0.96, 2.4, 7, 1), glow('#ffe2b8', 2.4), { p: [0, y - 7.4, 16] }); B.add(cbox(46, 26, 26, 6), pl2, { p: [0, y - 2, -10] }); }
  if (halo) B.add(plane(w * 1.75, h * 2), ledMat('desk', 'haze', { map: blob(1), gain: 0.42, double: true }), { p: [0, 20, -T - 74], led: 0.5 });
  // หลังจอ
  const bw = Math.min(w * 0.72, 760), bh = h * 0.62; B.add(bend(slab(bw, bh, 34, 12, seg), R, -T - 14), pl); B.add(bend(slab(bw * 0.97, 16, 6, 2, seg), R, -T - 32), pl2, { p: [0, -bh * 0.36, 0] });
  const z = -T - 31.6; for (let i = 0; i < 26; i++) B.add(cbox(bw * 0.012, 14, 1.4, 0.3), dark(), { p: [(i - 12.5) * bw * 0.022, bh * 0.4, z + (R ? (((i - 12.5) * bw * 0.022) ** 2) / 2 / R : 0)] });
  B.add(cbox(132, 132, 12, 5), pl2, { p: [0, 0, z - 2] });
  const L = m.led ? led : ac, back2 = (g, o = {}) => B.add(g, L, { r: [0, Math.PI, 0], led: 'uv', ...o, p: [o.p?.[0] || 0, o.p?.[1] || 0, z - 1 + (R ? ((o.p?.[0] || 0) ** 2) / 2 / R : 0)] });
  if (m.back === 'ring') { B.add(new THREE.TorusGeometry(98, 7, 10, 72), L, { p: [0, 0, z - 1], led: 'uv' }); B.add(new THREE.TorusGeometry(110, 3, 8, 72), pl2, { p: [0, 0, z] }); }
  if (m.back === 'hexring') { B.add(new THREE.TorusGeometry(104, 5, 4, 6), L, { p: [0, 0, z - 1], r: [0, 0, Math.PI / 6], led: 'uv' }); }
  if (m.back === 'oval') B.add(new THREE.TorusGeometry(48, 4, 8, 60), L, { p: [0, 0, z - 1.5], s: [2.4, 1.8, 1], led: 'uv' });
  if (m.back === 'slash') { for (let i = 0; i < 3; i++) back2(extr(poly([[0, 0], [9, 0], [62, 92], [53, 92]]), 2, 0.6), { p: [bw * 0.4 - i * 20, -40], led: i / 3 }); const t = label('ROG', '#fff', { size: 120 }); B.add(plane(46 * t.ratio, 46), m.led ? ledMat('desk', 'strip', { map: t.map, gain: 1.8 }) : label('ROG', ink(body), { size: 120 }).mat, { p: [-bw * 0.28, bh * 0.16, z - 0.8 + (R ? (bw * 0.28) ** 2 / 2 / R : 0)], r: [0, Math.PI, 0], led: 'uv' }); }
  if (m.back === 'wing') for (const s of [-1, 1]) back2(extr(poly([[70, 10], [bw * 0.4, 58], [bw * 0.4, 48], [78, -4]].map(([x, y]) => [x * s, y])), 2, 0.6), { led: s > 0 ? 0.2 : 0.7 });
  if (m.back === 'line') B.add(bend(slab(bw * 0.8, 4, 2, 0.6, seg), R, z), L, { p: [0, bh * 0.22, 0], led: 'x' });
  const bl = label(m.brand.toUpperCase(), ink(body), { size: 90 }), bx = m.back === 'slash' ? 0 : -bw * 0.3; B.add(plane(18 * bl.ratio, 18), bl.mat, { p: [bx, -bh * 0.22, z - 0.7 + (R ? bx * bx / 2 / R : 0)], r: [0, Math.PI, 0] });
  // ข้อต่อ
  B.add(cbox(96, 96, 14, 3), mt, { p: [0, 0, z - 13] }); for (const x of [-1, 1]) for (const y of [-1, 1]) B.add(disc(4, 2, 0.6, 12), dark(), { p: [x * 38, y * 38, z - 20], r: [0, Math.PI, 0] });
  if (arm) {
    const pz = -back + 42, y0 = -34, e = [118, y0, (pz + z) / 2 - 10], q = [0, y0, z - 34]; B.add(cbox(60, 46, 40, 6), mt, { p: [0, -12, z - 30] }); B.add(disc(17, 40, 4, 28), mt, { p: [q[0], y0 - 20, q[2]], r: UP });
    B.add(disc(17, gnd * -1 + y0 - 6, 2, 28), mt, { p: [0, gnd + 6, pz], r: UP }); B.add(disc(24, 34, 4, 28), mt, { p: [0, y0 - 40, pz], r: UP }); B.add(cbox(96, 10, 78, 3), mt, { p: [0, gnd + 5, pz + 4] }); B.add(cbox(80, 60, 8, 2), mt, { p: [0, gnd - 26, pz - 38] });
    const bar = (a, b, y) => { const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), ry = -Math.atan2(dz, dx); B.add(cbox(l + 10, 32, 28, 9), mt, { p: [(a[0] + b[0]) / 2, y, (a[2] + b[2]) / 2], r: [0, ry, 0] }); B.add(cbox(l * 0.7, 6, 29.4, 2), ac, { p: [(a[0] + b[0]) / 2, y, (a[2] + b[2]) / 2], r: [0, ry, 0] }); }; bar([0, 0, pz], e, y0 - 24); bar(e, q, y0 + 10); B.add(disc(18, 72, 4, 28), mt, { p: [e[0], y0 - 42, e[2]], r: UP });
  } else {
    const cz = z - 34, top = 40, col = top - gnd - 8; B.add(cbox(74, 60, 36, 6), mt, { p: [0, 0, z - 30] });
    if (m.foot === 'tri' || m.foot === 'v') B.add(extr(rrect(m.foot === 'tri' ? 56 : 48, 26, 10), col, 2, 5), mt, { p: [0, gnd + 8, cz - 6], r: UP }); else B.add(cbox(m.foot === 'hex' ? 78 : 62, col, 18, 5), mt, { p: [0, gnd + 8 + col / 2, cz - 6] });
    B.add(cbox(34, 30, 24, 8), dark(), { p: [0, gnd + 62, cz - 6] }); B.add(new THREE.TorusGeometry(17, 3, 8, 30), ac, { p: [0, gnd + 62, cz + 7] });
    const leg = (a, l, t = 30) => B.at([0, gnd, cz], [0, a, 0], (b) => { b.add(extr(poly([[-t / 2, 0], [t / 2, 0], [t * 0.28, l], [-t * 0.28, l]]), 12, 3), mt, { p: [0, 13, 0], r: [Math.PI / 2, 0, 0] }); b.add(cbox(5, 1.5, l * 0.7, 0.5), ac, { p: [0, 13.2, l * 0.45] }); });
    if (m.foot === 'tri') { leg(0.86, 178); leg(-0.86, 178); leg(Math.PI, 78, 34); B.add(disc(40, 18, 5, 40), mt, { p: [0, gnd, cz], r: UP }); B.add(new THREE.TorusGeometry(34, 2.4, 8, 44), m.led ? led : ac, { p: [0, gnd + 18, cz], r: UP, led: 'uv' }); }
    else if (m.foot === 'v') { leg(0.74, 200, 34); leg(-0.74, 200, 34); B.add(cbox(66, 16, 60, 6), mt, { p: [0, gnd + 9, cz - 4] }); }
    else if (m.foot === 'hex') { const s = [...Array(6)].map((_, i) => [Math.cos(i * Math.PI / 3) * 128, Math.sin(i * Math.PI / 3) * 100]); B.add(extr(poly(s), 11, 3), pl, { p: [0, gnd, cz + 28], r: UP }); }
    else { B.add(extr(rrect(236, 178, 14), 9, 3, 6), mt, { p: [0, gnd, cz + 34], r: UP }); B.add(cbox(90, 1.2, 4, 0.4), ac, { p: [0, gnd + 9.4, cz + 104] }); }
    shadow(B, 260, 190, [0, gnd + 0.6, cz + 30]);
  }
  // สายไฟเลื้อยลงหลังโต๊ะ
  for (const [x, k] of [[16, 0], [-14, 1]]) B.add(tube([[x * 2.4, -bh * 0.3, z - 2], [x * 1.6, -bh * 0.36, z - 34], [x, gnd + 90, z - 56], [x * 1.4, gnd + 12, -back + 26], [x * 1.4, gnd + 3, -back + 4], [x * 1.4, gnd - 70, -back - 8]], 2.6, 40, 8), rubber(), { led: k });
  return B.build('monitor');
}

class ShapeCurve extends THREE.Curve { constructor(s) { super(); this.s = s; } getPoint(t, o = new THREE.Vector3()) { const p = this.s.getPointAt(t % 1); return o.set(p.x, p.y, 0); } }
function buildPad(p, L, art, a, b) {
  const B = new Builder(), { w, d, r } = L.pad, map = padTexture(art, a, b, w, d, p.brand === 'ลายทั่วไป' ? '' : p.brand, rng), top = new THREE.MeshStandardMaterial({ map, color: new THREE.Color().setScalar(0.55), roughness: p.hard ? 0.45 : art === 'leather' ? 0.5 : 0.95, metalness: 0 });
  const g = new THREE.ShapeGeometry(rrect(w - 1.4, d - 1.4, r), 8), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / w + 0.5, P.getY(i) / d + 0.5);
  B.add(extr(rrect(w, d, r), 4, 0.8, 8), rubber(), { r: UP }); B.add(g, top, { p: [0, 4.05, 0], r: UP }); const c = new ShapeCurve(rrect(w - 1, d - 1, r)), n = 220;
  if (p.led) { B.add(new THREE.TubeGeometry(c, n, 2.1, 8, true), ledMat('desk', 'strip', { gain: 1.4 }), { p: [0, 3, 0], r: UP, led: 'uv' }); B.add(cbox(74, 13, 24, 4), plastic('#17181b', 0.5), { p: [-w / 2 + 90, 6.5, -d / 2 - 4] }); }
  else if (p.stitch) B.add(new THREE.TubeGeometry(c, n, 1.1, 6, true), plastic(isLight(a) ? shade(a, 0.45) : shade(a, 1.2), 0.9), { p: [0, 3.5, 0], r: UP });
  shadow(B, w * 0.84, d * 0.86, [0, 0.5, 0]); if (p.led) B.add(plane(w + 240, d + 200), ledMat('desk', 'haze', { map: blob(1), gain: 0.14, clip: 'desk' }), { p: [0, 1, 0], r: UP, led: 0.5 });
  return { group: B.build('pad'), own: [map, top] };
}

function topMat(kind, hex) { if (kind === 'custom') return plastic(calm(hex), 0.5); if (kind === 'carbon') return carbon(); if (kind === 'black') return plastic('#17181b', 0.62); if (kind === 'white') return plastic(calm('#eceef0'), 0.45); return deskWood(kind); }
/* จุดกำเนิดอยู่กลางผิวโต๊ะ */
function buildDesk(k, w, kind, hex, metalHex) {
  const B = new Builder(), d = k.depth, th = k.brand === 'IKEA' && k.legs === 'drawer' ? 38 : k.legs === 'frame' ? 34 : 27, H = DESK_H - th, m = paint(calm(metalHex, 0.75), 0.5), top = topMat(kind, hex), led = ledMat('desk', 'strip', { gain: 1.4 }), ac = k.accent ? plastic(shade(k.accent, 0.55), 0.4) : null, x1 = w / 2 - 90, foot = (x, z) => B.add(disc(17, 8, 2, 20), rubber(), { p: [x, -DESK_H, z], r: UP }), y = (v) => -DESK_H + v;
  if (k.legs === 'z' || kind === 'carbon') { const c = 60, X = w / 2, Z = d / 2; B.add(extr(poly([[-X + c, -Z], [-X * 0.45, -Z], [-X * 0.4, -Z + 34], [X * 0.4, -Z + 34], [X * 0.45, -Z], [X - c, -Z], [X, -Z + c], [X, Z], [-X, Z], [-X, -Z + c]]), th, 3), top, { p: [0, -th, 0], r: UP }); }
  else B.add(cbox(w, th, d, kind === 'white' || kind === 'black' ? 4 : 3), top, { p: [0, -th / 2, 0] });
  if (k.mat) { B.add(extr(rrect(w - 16, d - 60, 12), 2.2, 0.8, 6), plastic('#1c1d21', 0.85), { p: [0, 0, 22], r: UP }); B.add(cbox(w - 30, 3, 34, 1), brush('#33363c', 0.5), { p: [0, 0.4, -d / 2 + 22] }); }
  if (k.rail) { B.add(cbox(w - 60, 34, 26, 3), brush('#26282c', 0.5), { p: [0, -20, -d / 2 - 14] }); B.add(cbox(w - 70, 7, 27, 1), dark(), { p: [0, -12, -d / 2 - 14] }); }
  // คานใต้โต๊ะและรางเก็บสาย
  B.add(cbox(w - 260, 34, 40, 3), m, { p: [0, -th - 17, -d * 0.22] }); if (k.legs !== 'drawer') B.add(cbox(w - 260, 34, 40, 3), m, { p: [0, -th - 17, d * 0.18] }); B.add(cbox(w * 0.5, 60, 100, 6), paint(shade(metalHex, 0.9), 0.6), { p: [0, -th - 40, -d / 2 + 70] });
  if (k.legs === 't') for (const s of [-1, 1]) { const x = s * (w / 2 - 210); B.add(cbox(86, 26, d - 90, 5), m, { p: [x, y(24), 0] }); B.add(cbox(80, 210, 54, 4), m, { p: [x, y(140), -20] }); B.add(cbox(72, 240, 46, 3), metal(isLight(metalHex) ? '#c9ccd2' : '#3a3d43', 0.35), { p: [x, y(350), -20] }); B.add(cbox(80, H - 450, 54, 4), m, { p: [x, y(450 + (H - 450) / 2), -20] }); B.add(cbox(70, 14, d - 160, 3), m, { p: [x, -th - 7, 0] }); for (const z of [-1, 1]) foot(x, z * (d / 2 - 80)); if (ac) B.add(cbox(88, 6, 58, 1), ac, { p: [x, y(250), -20] }); }
  if (k.legs === 't') { B.add(cbox(116, 20, 40, 4), plastic('#111215', 0.4), { p: [w * 0.3, -th - 10, d / 2 - 26] }); for (let i = 0; i < 5; i++) B.add(disc(5, 1.4, 0.3, 14), plastic('#3a3d43'), { p: [w * 0.3 - 40 + i * 20, -th - 10, d / 2 - 6] }); }
  if (k.legs === 'four') for (const s of [-1, 1]) { for (const z of [-1, 1]) { B.add(cbox(52, H - 6, 52, 5), m, { p: [s * x1, y(H / 2 + 5), z * (d / 2 - 60)] }); foot(s * x1, z * (d / 2 - 60)); } B.add(cbox(40, 34, d - 170, 3), m, { p: [s * x1, -th - 17, 0] }); if (ac) B.add(cbox(6, H * 0.5, 30, 2), ac, { p: [s * (x1 + 27), y(H * 0.45), d / 2 - 60] }); }
  if (k.legs === 'z') for (const s of [-1, 1]) { const D = d / 2 - 40, h = H, t = 54, pr = [[-D, 0], [D, 0], [D, t], [-D + 150, t], [D * 0.72, h - t], [D, h - t], [D, h], [-D, h], [-D, h - t], [D * 0.42, h - t], [-D + 30, t], [-D, t]]; B.add(extr(poly(pr), 56, 5), m, { p: [s * x1 + 28, y(4), 0], r: [0, -Math.PI / 2, 0] }); const a = [-D + 90, t], b = [D * 0.57, h - t], l = Math.hypot(b[0] - a[0], b[1] - a[1]) - 60; if (k.led) B.add(cbox(5, 7, l, 1.6), led, { p: [s * (x1 + 29), y(4 + (a[1] + b[1]) / 2), (a[0] + b[0]) / 2], r: [-Math.atan2(b[1] - a[1], b[0] - a[0]), 0, 0], led: 'z' }); foot(s * x1, -D + 40); foot(s * x1, D - 40); if (ac) B.add(cbox(60, 6, D * 1.6, 2), ac, { p: [s * x1, y(62), 0] }); }
  if (k.legs === 'a') for (const s of [-1, 1]) { const D = d / 2 - 60; for (const z of [-1, 1]) { const dz = 70, l = Math.hypot(H, dz); B.add(cbox(44, l - 6, 44, 6), m, { p: [s * (x1 - 20), y(H / 2 + 3), z * (D - dz / 2)], r: [z * -Math.atan(dz / H), 0, 0] }); foot(s * (x1 - 20), z * D); } B.add(cbox(40, 40, D * 2 - 60, 4), m, { p: [s * (x1 - 20), y(H * 0.34), 0] }); B.add(cbox(44, 30, D * 2 - 100, 4), m, { p: [s * (x1 - 20), -th - 15, 0] }); }
  if (k.legs === 'frame') { for (const s of [-1, 1]) { B.add(extr((() => { const o = rrect(d - 70, H - 4, 6, 0, H / 2); o.holes.push(rrect(d - 70 - 88, H - 92, 4, 0, H / 2, THREE.Path)); return o; })(), 44, 3), m, { p: [s * x1 - 22, y(4), 0], r: [0, Math.PI / 2, 0] }); foot(s * x1, -d / 2 + 70); foot(s * x1, d / 2 - 70); } const l = Math.hypot(x1 * 2, H * 0.72), a = Math.atan2(H * 0.72, x1 * 2); for (const q of [-1, 1]) B.add(cbox(l - 40, 20, 6, 1.5), m, { p: [0, y(H * 0.5), -d / 2 + 58 + q * 4], r: [0, 0, q * a] }); }
  if (k.legs === 'drawer') { const D = Math.min(580, d - 30); for (const s of [-1, 1]) { const x = s * (w / 2 - 200); B.add(cbox(360, H - 24, D, 4), m, { p: [x, y(24 + (H - 24) / 2), 0] }); const hs = [90, 90, 120, 150, 190], tot = hs.reduce((a, b) => a + b); let Y = H - 8; for (const q of hs) { const hh = q / tot * (H - 40); B.add(cbox(346, hh - 5, 14, 2.4), m, { p: [x, y(Y - hh / 2), D / 2 + 5] }); B.add(cbox(120, 9, 4, 1.4), dark(), { p: [x, y(Y - 10), D / 2 + 11.4] }); Y -= hh; } for (const fx of [-150, 150]) for (const fz of [-1, 1]) B.add(cbox(30, 24, 30, 3), rubber(), { p: [x + fx, y(12), fz * (D / 2 - 40)] }); } }
  if (k.led) { B.add(cbox(w - 130, 6, 5, 1.6), led, { p: [0, -th + 6, d / 2 - 1 - (k.legs === 'z' || kind === 'carbon' ? 33 : 0)], led: 'x' }); for (const s of [-1, 1]) B.add(cbox(5, 6, d - 160, 1.6), led, { p: [s * (w / 2 + 0.5), -th + 6, 0], led: 'z' }); B.add(plane(w * 1.7, d * 2.4), ledMat('desk', 'haze', { map: blob(1), gain: 0.17 }), { p: [0, -DESK_H + 3, 0], r: UP, led: 0.5 }); }
  B.add(plane(w * 1.28, d * 1.6), shadeF(), { p: [0, -DESK_H + 1.4, 0], r: UP });
  return B.build('desk');
}

/* ชุดโต๊ะคอม: สร้างใหม่เฉพาะชิ้นที่เปลี่ยน การเลื่อนตำแหน่งไม่ต้องสร้างใหม่ */
export class Setup {
  constructor() { this.root = new THREE.Group(); this.root.name = 'setup'; this.root.scale.setScalar(0.01); this.slots = {}; this.L = null; this.dim = null; }
  put(name, key, build) { const cur = this.slots[name]; if (cur?.key === key) return cur; if (cur) this.free(cur); const n = build(); n.key = key; n.group.userData.part = name; this.slots[name] = n; this.root.add(n.group); return n; }
  free(s) { dispose(s.group); s.own?.forEach((x) => x.dispose()); }
  screen(kind, m, info, img, a, b) {
    if (isShader(kind)) { const s = shaderScreen(kind); s.uniforms.uR.value = m.asp; return { mat: s, own: [] }; }
    if (kind === 'off' || (kind === 'image' && !img)) return { mat: new THREE.MeshStandardMaterial({ color: '#050506', roughness: 0.16, metalness: 0 }), own: [] };
    const t = kind === 'image' ? imageTexture(img, m.asp) : specTexture(m.asp, info, a, b), mat = new THREE.MeshBasicMaterial({ map: t }); return { mat, own: [t, mat], dim: mat };
  }
  update(s, { info = [], img = null, n = 0 } = {}) {
    const u = s.setup, q = s.kb, J = JSON.stringify, bench = s.mode !== 'pc', on = u.on || bench; this.root.visible = on; this.host = null; const W = 0.01, wide = () => clips.pc.value.set(-999, -999, 999, 999);
    if (!on) { wide(); this.L = null; return null; }
    const L = this.L = computeSetup(s), m = byId(MONITORS, bench ? s.mac.display : u.monitor), p = byId(PADS, u.pad), k = byId(DESKS, u.desk), ms = byId(MICE, u.mouse);
    clips.desk.value.set(...L.rect.map((v) => v * W)); if (L.onDesk) clips.pc.value.copy(clips.desk.value); else wide();
    const top = u.top || k.top, dk = this.put('desk', J([k.id, L.w, top, top === 'custom' && u.topHex, u.legs]), () => ({ group: buildDesk(k, L.w, top, u.topHex, u.legs || k.metal) })); dk.group.position.set(L.cx, L.top, L.cz);
    const a = s.rgb.all.a, b = s.rgb.all.b; this.dim = null;
    if (L.mons.length) {
    const back = Math.round(L.mons[0].p[2] - (L.cz - L.d / 2)), two = !bench && u.count === 2, arm = !bench && u.stand === 'arm', mc = bench ? s.mac.dispHex : u.monColor;
    const mk = J([m.id, mc, arm, two, u.bar, u.halo, back, u.screen, u.screen === 'spec' && [info, a, b], u.screen === 'image' && n]);
    const mo = this.put('monitor', mk, () => { const g = new THREE.Group(), sc = this.screen(u.screen, m, info, img, a, b), one = m.foot === 'apple' ? buildAppleDisplay(m, ...screenSize(m), { color: mc, smat: sc.mat, back }) : buildMonitor(m, { color: mc, arm, back, smat: sc.mat, bar: u.bar, halo: u.halo }); g.add(one); if (two) g.add(one.clone()); return { group: g, own: sc.own, dim: sc.dim, smat: sc.mat }; });
    mo.group.children.forEach((g, i) => { g.position.set(...L.mons[i].p); g.rotation.y = L.mons[i].ry; }); this.dim = mo.dim; this.curve = m.r; this.asp = m.asp; mo.asp = m.asp; this.host = mo;
    } else this.drop('monitor');
    const art = u.padArt || p.art, pa = u.padA || p.a, pb = u.padB || p.b, pd = this.put('pad', J([p.id, L.pad.w, L.pad.d, art, pa, pb]), () => buildPad(p, L, art, pa, pb)); pd.group.position.set(...L.pad.p);
    const mu = this.put('mouse', J([ms.id, u.mouseColor, u.grip]), () => { const o = buildMouse(ms, u.mouseColor, u.grip), g = new THREE.Group(), B = new Builder(); shadow(B, ms.dims[1] * 1.12, ms.dims[0] * 1.08, [0, 0.35, 0]); g.add(o.group, B.build()); return { group: g }; }); mu.group.position.set(...L.mouse.p); mu.group.rotation.y = L.mouse.ry;
    if (ms.wired) { const [x, y, z] = L.mouse.p, e = L.cz - L.d / 2, x2 = x + 60; this.put('cable', J([ms.id, x, y, z, e, u.mouseColor]), () => { const B = new Builder(); B.add(tube([[x + 3, y + 9, z - ms.dims[0] / 2 + 3], [x + 10, y + 4, z - ms.dims[0] / 2 - 50], [x + 46, L.top + 6, L.pad.p[2] - L.pad.d / 2 + 20], [x2 + 30, L.top + 3, L.pad.p[2] - L.pad.d / 2 - 40], [x2, L.top + 3, e + 60], [x2, L.top + 2, e + 6], [x2, L.top - 60, e - 8]], 1.9, 70, 7), plastic(u.mouseColor || '#17181b', 0.7)); const g = B.build('cable'); return { group: g }; }).group.userData.part = 'mouse'; } else this.drop('cable');
    if (q.on) {
      const sp = kbSpec(s), { on, react, sound, vol, ...look } = q; void on; void sound; void vol; const out = (B, w, d, p) => shadow(B, w, d, p), kb = this.put('keyboard', J(look), () => { out.wire = null; const o = buildKeyboard(sp, out); o.wire = out.wire; return o; }); kb.group.position.set(...L.kb.p); this.rig = kb.rig; kb.rig.u.uReact.value = { none: 0, glow: 1, ripple: 2 }[react]; kb.rig.liftTo = this.bare ? LIFT : 0;
      if (kb.wire) { const e = L.cz - L.d / 2 - L.kb.p[2]; this.put('kbwire', J([kb.wire, sp.wire, sp.wireHex, Math.round(e)]), () => ({ group: buildWire(sp, kb.wire, e, 70) })).group.position.set(...L.kb.p); this.slots.kbwire.group.userData.part = 'keyboard'; } else this.drop('kbwire');
    } else { this.drop('keyboard'); this.drop('kbwire'); this.rig = null; }
    this.typing(this.type);
    return L;
  }
  drop(k) { if (this.slots[k]) { this.free(this.slots[k]); delete this.slots[k]; } }
  /* สลับภาพบนจอเป็นหน้ากระดาษที่พิมพ์อยู่ โดยไม่ต้องสร้างจอใหม่ */
  typing(on) { this.type = on; const mo = this.host; if (!mo) return; if (on) { this.page ||= new TypeScreen(); this.page.fit(mo.asp); } const to = on ? this.page.mat : mo.smat; mo.group.traverse((o) => { if (o.material === mo.smat || (this.page && o.material === this.page.mat)) o.material = to; }); }
  /* ตอนแยกชิ้นให้เหลือแต่โต๊ะ จะได้ไม่บังชิ้นส่วน */
  clear(v) { for (const k in this.slots) if (k !== 'desk') this.slots[k].group.visible = !v; }
  tick(dt = 0) { this.rig?.tick(dt); if (this.type) this.page.mat.color.setScalar(zones.desk.u.uPower.value); if (this.dim) { const z = zones.desk.u, k = 0.95 * z.uPower.value; this.dim.color.setScalar(k); } }
  focus(cat) {
    const L = this.L; if (!L) return null; const V = (p) => new THREE.Vector3(...p).multiplyScalar(0.01), f = cat === 'all' && L.view ? L.view : L.box, w = f.x1 - f.x0;
    if (cat === 'monitor') { const n = L.mons.length, mw = n === 2 ? L.fw * 2 : L.fw, c = [(L.mons[0].p[0] + L.mons[n - 1].p[0]) / 2, L.mons[0].p[1] - 40, L.mons[0].p[2]]; return { target: V(c), dir: new THREE.Vector3(0.36 * L.side * -1, 0.13, 1), size: [mw * (this.curve ? 1.24 : 1.12), L.sh + 210] }; }
    if (cat === 'mouse') return { target: V([L.mouse.p[0], L.mouse.p[1] + 14, L.mouse.p[2]]), dir: new THREE.Vector3(-0.62, 0.66, 0.9), size: [190, 160] };
    if (cat === 'keyboard' && L.kb) return { target: V([L.kb.p[0], L.kb.p[1] + 16, L.kb.p[2] + 6]), dir: new THREE.Vector3(-0.34, 0.86, 1), size: [L.kb.w * 1.16, L.kb.d * 1.7] };
    if (cat === 'pad') return { target: V(L.pad.p), dir: new THREE.Vector3(0.12, 0.95, 0.8), size: [L.pad.w * 1.12, L.pad.d * 1.2] };
    if (cat === 'desk') return { target: V([L.cx, (L.floor + f.y1) / 2, L.cz]), dir: new THREE.Vector3(-0.42 * L.side, 0.22, 1), size: [L.w * 1.2, (f.y1 - L.floor) * 1.16] };
    return { target: V([(f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2, (f.z0 + f.z1) / 2]), dir: L.view ? new THREE.Vector3(-0.3 * L.side, L.tilt, 1) : null, size: [w * 1.06, (f.y1 - f.y0) * 1.16] };
  }
}

