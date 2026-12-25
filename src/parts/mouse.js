import * as THREE from 'three';
import { Builder, cbox, revolve, tube } from '../core/builder.js';
import { calm, plastic, dark, rubber, label, ink, isLight, shade, alu } from '../core/materials.js';
import { appleShape } from './unit-kit.js';
import { ledMat } from '../core/led.js';

const bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2)), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
/* ผิวตัวเมาส์เป็นฟังก์ชัน: u จากหน้า (0) ไปท้าย (1), v จากขอบซ้ายล่าง (0) ข้ามหลังไปขอบขวาล่าง (1) */
function surface(m) {
  const [L, W, H] = m.dims, ergo = m.shape === 'ergo' || m.shape === 'mmo', wing = m.shape === 'wing', nw = wing ? 5.5 : 4;
  return (u, v) => {
    u = clamp(u, 0, 1); const q = Math.abs(2 * u - 1), th = Math.PI * (1 - clamp(v, 0, 1)), c = Math.cos(th), s = Math.max(0, Math.sin(th));
    let kw = Math.pow(Math.max(0, 1 - Math.pow(q, nw)), 1 / nw), kh = Math.pow(Math.max(0, 1 - Math.pow(q, u < 0.5 ? 9 : 3.4)), u < 0.5 ? 0.3 : 0.42);
    kw *= (wing ? 0.86 : 0.93) + 0.07 * u - (ergo ? 0.05 : 0.09) * bump(u, 0.42, 0.2);
    if (c < 0 && (ergo || wing)) kw *= 1 - 0.13 * bump(u, 0.42, 0.18) * Math.pow(s, 0.4);
    if (wing && c < 0) kw *= 1 + 0.26 * bump(u, 0.62, 0.2) * Math.pow(1 - s, 1.5);
    const hump = ergo ? 0.5 + 0.5 * bump(u, 0.56, 0.36) : 0.54 + 0.46 * bump(u, 0.6, 0.42);
    const x = W / 2 * kw * Math.sign(c) * Math.pow(Math.abs(c), 0.72); let y = H * kh * hump * Math.pow(s, wing ? 0.62 : 0.56);
    if (ergo) y *= 1 - 0.13 * x / (W / 2); return [x, 1.4 + y, (u - 0.5) * L];
  };
}
function grid(f, U, V) { const pos = [], uv = [], idx = []; U.forEach((u, i) => V.forEach((v, j) => { pos.push(...f(u, v)); uv.push(j / (V.length - 1), 1 - i / (U.length - 1)); if (i && j) { const w = V.length, a = (i - 1) * w + j - 1, b = a + 1, c = i * w + j - 1, d = c + 1; idx.push(a, c, b, b, c, d); } })); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
const lin = (a, b, n) => [...Array(n + 1)].map((_, i) => a + (b - a) * i / n);

/* Magic Mouse: เปลือกอะคริลิกผิวเดียวไร้ปุ่ม วางบนฐานอะลูมิเนียม */
function buildMagic(m, color) {
  const B = new Builder(), [L, W, H] = m.dims, body = color || m.body, side = (u) => W / 2 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * u - 1), 3)), 1 / 2.6), top = (u) => (H - 5) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * u - 1), 2.5)), 0.55);
  const f = (u, v) => { const c = -Math.cos(Math.PI * v), s = Math.sin(Math.PI * v); return [side(u) * c, 5 + top(u) * Math.pow(Math.max(0, s), 0.8), (u - 0.5) * L]; }, U = lin(0, 1, 44).map((t) => 0.5 - 0.5 * Math.cos(Math.PI * t)), V = lin(0, 1, 40), base = (k, y0, y1) => grid((u, v) => { const s = side(u); return [s * (1 - (v < 0.5 ? k : 0)) * (v === 0 || v === 1 ? 1 : 1), v < 0.5 ? y0 : y1, (u - 0.5) * L * (1 - (v < 0.5 ? k : 0))]; }, U, [0, 1]);
  B.add(grid(f, U, V), plastic(calm(body, 0.56), 0.24)); const A = alu(color ? shade(color, 0.85) : '#c9ccd1'); for (const s of [1, -1]) { const g = base(0.07, 1.2, 5.1); if (s < 0) { g.scale(-1, 1, 1); g.index.array.reverse(); g.computeVertexNormals(); } B.add(g, A); }
  B.add(cbox(W * 0.62, 1.4, L * 0.72, 0.5), dark(), { p: [0, 0.9, 0] }); for (const l of appleShape(9)) { const g = new THREE.ShapeGeometry(l, 10), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = L * 0.27 - P.getY(i), u = z / L + 0.5, v = Math.acos(Math.max(-1, Math.min(1, -x / side(u)))) / Math.PI, p = f(u, v); P.setXYZ(i, x, p[1] + 0.12, z); } g.computeVertexNormals(); B.add(g, plastic(isLight(body) ? '#a9adb5' : '#5a5e67', 0.5)); }
  return { group: B.build('mouse'), H };
}

export function buildMouse(m, color, grip = '') {
  if (m.shape === 'magic') return buildMagic(m, color);
  const f = surface(m), B = new Builder(), body = color || m.body, pl = plastic(calm(body), 0.42), ac = plastic(color ? shade(calm(color), isLight(color) ? 0.86 : 1.6) : calm(m.accent), 0.34), led = ledMat('desk'), [L, W, H] = m.dims;
  const nrm = (u, v) => { const e = 0.004, a = f(u - e, v), b = f(u + e, v), c = f(u, v - e), d = f(u, v + e); return new THREE.Vector3().crossVectors(new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), new THREE.Vector3(d[0] - c[0], d[1] - c[1], d[2] - c[2])).normalize(); };
  const off = (u, v, k) => { const p = f(u, v), n = nrm(u, v); return [p[0] + n.x * k, p[1] + n.y * k, p[2] + n.z * k]; };
  /* แผ่นปิดผิวตามส่วนโค้ง ขอบพับลงเนื้อ */
  const patch = (u0, u1, v0, v1, k, n = 8) => { const U = lin(u0, u1, n), V = lin(v0, v1, n), eu = (u1 - u0) * 0.07, ev = (v1 - v0) * 0.07; return grid((u, v) => off(u, v, u === U[0] || u === U[n] || v === V[0] || v === V[n] ? -0.5 : k), [U[0], u0 + eu, ...U.slice(1, n), u1 - eu, U[n]], [V[0], v0 + ev, ...V.slice(1, n), v1 - ev, V[n]]); };
  const flat = (u0, u1, v0, v1, k, n = 6) => grid((u, v) => off(u, v, k), lin(u0, u1, n), lin(v0, v1, n));
  const seam = (pts, r = 0.42) => B.add(tube(pts.map(([u, v]) => off(u, v, 0.02)), r, pts.length * 3, 5), dark());
  B.add(grid(f, lin(0, 1, 44).map((t) => 0.5 - 0.5 * Math.cos(Math.PI * t)), lin(0, 1, 40)), pl);
  B.add(cbox(W * 0.72, 1.4, L * 0.8, 0.5), dark(), { p: [0, 0.8, 0] });
  // ร่องปุ่มคลิกซ้ายขวา
  const cut = m.shape === 'wing' ? 0.5 : 0.46; seam(lin(0.02, cut, 14).map((u) => [u, 0.5]), 0.6); seam(lin(0.205, 0.795, 18).map((v) => [cut, v])); for (const v of [0.205, 0.795]) seam(lin(0.03, cut, 12).map((u) => [u, v]));
  // ล้อเลื่อน
  const w0 = f(0.2, 0.5); B.add(flat(0.1, 0.31, 0.462, 0.538, 0.14), dark()); B.at([0, w0[1] - 8.2, w0[2]], [0, 0, 0], (b) => { b.add(revolve([[0, -3.6], [10.4, -3.6], [11, -3], [11, 3], [10.4, 3.6], [0, 3.6]], 40), rubber(), { r: [0, Math.PI / 2, 0] }); for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; b.add(cbox(5, 0.8, 0.9, 0.2), plastic('#26272b', 0.7), { p: [0, Math.sin(a) * 11.1, Math.cos(a) * 11.1], r: [-a + Math.PI / 2, 0, 0] }); } for (const s of [-1, 1]) b.add(new THREE.TorusGeometry(9.4, 0.7, 6, 40), m.led ? led : ac, { p: [s * 3.7, 0, 0], r: [0, Math.PI / 2, 0], led: 'uv' }); });
  B.add(patch(0.35, 0.41, 0.474, 0.526, 0.7, 4), ac); if (m.shape === 'wing') B.add(patch(0.43, 0.48, 0.474, 0.526, 0.7, 4), ac);
  // ปุ่มข้างฝั่งนิ้วโป้ง
  if (m.side === 12) { for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) B.add(patch(0.32 + i * 0.085, 0.395 + i * 0.085, 0.075 + j * 0.062, 0.128 + j * 0.062, 1.1, 4), i % 2 ? pl : ac); }
  else { B.add(patch(0.31, 0.445, 0.115, 0.182, 1.1), ac); B.add(patch(0.455, 0.59, 0.115, 0.182, 1.1), ac); if (m.shape === 'wing') { B.add(patch(0.27, 0.34, 0.06, 0.13, 1, 4), ac); for (const v of [0.222, 0.257]) B.add(patch(0.1, 0.2, v, v + 0.028, 0.8, 4), ac); } }
  // ผิวรังผึ้ง
  if (m.holes) { const hx = new THREE.CircleGeometry(2.3, 6), q = new THREE.Quaternion(), z = new THREE.Vector3(0, 0, 1); for (let i = 0; i < Math.floor(L * 0.36 / 5.3); i++) for (const sd of [-1, 1]) { const u = 0.53 + i * 5.3 / L; let v = 0.5, arc = 0, next = i % 2 ? 3.05 : sd > 0 ? 0 : 6.1, q0 = f(u, v); while (Math.abs(v - 0.5) < 0.27) { if (arc < next) { v += sd * 0.002; const q1 = f(u, v); arc += Math.hypot(q1[0] - q0[0], q1[1] - q0[1]); q0 = q1; continue; } next += 6.1; if (Math.abs(q0[0]) < 14 && u > 0.67 && u < 0.83) continue; const e = new THREE.Euler().setFromQuaternion(q.setFromUnitVectors(z, nrm(u, v))); B.add(hx, dark(), { p: off(u, v, 0.16), r: [e.x, e.y, e.z] }); } } }
  // ตรายี่ห้อ
  const a = f(0.75, 0.47), b = f(0.75, 0.53), dv = Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.06, t = label(m.brand.toUpperCase(), ink(body), { size: 72 }), lw = Math.min(23, 5.4 * t.ratio), lh = lw / t.ratio, hv = lw / dv / 2, hu = lh / L / 2; B.add(flat(0.75 - hu, 0.75 + hu, 0.5 - hv, 0.5 + hv, 0.22, 8), m.led ? ledMat('desk', 'strip', { map: t.map, gain: 1.7 }) : t.mat, { led: 'uv' });
  if (m.led && (m.shape === 'wing' || m.holes || m.shape === 'mmo')) for (const [v0, v1] of [[0.028, 0.052], [0.948, 0.972]]) B.add(patch(0.5, 0.93, v0, v1, 0.5, 14), led, { led: 'uv' });
  if (m.shape === 'ergo' || m.shape === 'wing') B.add(flat(0.36, 0.7, 0.05, 0.13, 0.12, 10), plastic(shade(calm(body), isLight(body) ? 0.9 : 0.8), 0.85));
  // เทปกันลื่น
  if (grip) { const t = plastic(calm(grip), 0.95); for (const v of [[0.04, 0.105], [0.86, 0.96]]) B.add(patch(0.3, 0.8, v[0], v[1], 0.75, 10), t); for (const v of [[0.26, 0.44], [0.56, 0.74]]) B.add(patch(0.06, 0.4, v[0], v[1], 0.6, 8), t); }
  const g = B.build('mouse');
  return { group: g, H };
}
