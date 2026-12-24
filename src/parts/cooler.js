import * as THREE from 'three';
import { Builder, cbox, disc, pipe, extr, rrect, plane, unitBox, revolve, tube, rigid, poly, circHole } from '../core/builder.js';
import { plastic, metal, brush, paint, label, chrome, copper, rubber, isLight, ink, finMat, screenMat, acrylic, fluid, dark, shade, gloss } from '../core/materials.js';
import { ledMat } from '../core/led.js';
import { lcdTexture } from '../core/lcd.js';
import { FanSet, fanParts } from './fan.js';

const Z = 'cooler';

/* บล็อกปั๊มบนซีพียู ฐานอยู่ที่ z=0 */
export function buildPump(c, white) {
  const B = new Builder(), body = white ? '#eceef1' : c.body, pl = plastic(body, 0.4), led = ledMat(Z), sil = metal('#c5c8ce', 0.3);
  B.add(disc(27, 6, 0.6, 40), copper()); 
  B.add(cbox(74, 74, 3, 1), metal('#2b2d31', 0.4), { p: [0, 0, 7] });
  for (const a of [-1, 1]) for (const b of [-1, 1]) { B.add(cbox(26, 9, 3, 0.8), metal('#2b2d31', 0.4), { p: [a * 34, b * 34, 7], r: [0, 0, a * b * 0.785] }); B.add(disc(4.6, 12, 1, 14), sil, { p: [a * 40, b * 40, 5] }); B.add(new THREE.CylinderGeometry(3.4, 3.4, 9, 10), metal('#8b8f96', 0.4), { p: [a * 40, b * 40, 5], r: [Math.PI / 2, 0, 0] }); }
  const round = c.pump === 'round' || c.pump === 'dome', hex = c.pump === 'hex';
  let H = 52, W = 37;
  if (round) {
    B.add(revolve([[34, 8], [W, 11], [W, 44], [W - 1.5, 46]], 56), pl); B.add(revolve([[W + 0.3, 30], [W + 0.3, 33]], 56), sil);
    if (c.pump === 'dome') B.add(revolve([[36, 46], [33, 50], [26, 53.6], [14, 55.6], [0, 56]], 56), gloss(white ? '#eef0f3' : '#0d0e10'));
    if (c.face !== 'plain') B.add(revolve([[36.6, 46], [36.6, 49], [34, 51], [33, 51], [33, 46]], 64), led, { led: 'uv' }); else B.add(revolve([[36, 46], [35, 51], [0, 51]], 56), pl);
  } else {
    const pts = hex ? [...Array(6)].map((_, i) => [Math.cos(i * Math.PI / 3) * 41, Math.sin(i * Math.PI / 3) * 41]) : null, sh = (k) => (hex ? poly(pts.map(([x, y]) => [x * k, y * k])) : rrect((c.bigLcd ? 84 : 72) * k, (c.bigLcd ? 84 : 72) * k, 9 * k));
    W = c.bigLcd ? 42 : 36; B.add(extr(sh(0.97), 36, 2, 6), pl, { p: [0, 0, 8] }); B.add(extr(sh(1), 3.4, 0.8, 6), c.face === 'plain' ? sil : led, { p: [0, 0, 42.6], led: 'x' }); B.add(extr(sh(0.985), 5.4, 1.4, 6), pl, { p: [0, 0, 45.6] });
    if (c.face === 'plain') { B.add(disc(20, 3, 1, 32), plastic(shade(body, 0.7)), { p: [0, 0, 50.6] }); for (let i = 0; i < 9; i++) B.add(cbox(34, 1.6, 1, 0.2), dark(), { p: [0, (i - 4) * 3.8, 53.8] }); }
  }
  const zf = round ? 50.4 : 51.2;
  if (c.face === 'lcd') { const s = round ? 64 : c.bigLcd ? 78 : 64; if (round) { B.add(new THREE.CircleGeometry(32.6, 56), screenMat(lcdTexture), { p: [0, 0, zf] }); } else { B.add(plane(s, s), screenMat(lcdTexture), { p: [0, 0, zf + 0.1] }); } }
  else if (c.face === 'infinity') {
    B.add(extr(hex ? poly([...Array(6)].map((_, i) => [Math.cos(i * Math.PI / 3) * 36, Math.sin(i * Math.PI / 3) * 36])) : round ? rrect(65, 65, 32.4) : rrect(62, 62, 7), 0.6, 0, 16), gloss('#050608'), { p: [0, 0, zf - 0.6] });
    for (let i = 0; i < 6; i++) { const k = 1 - i * 0.135, m = ledMat(Z, 'strip', { gain: [2.3, 1.5, 0.95, 0.55, 0.3, 0.16][i] }); const o = hex ? poly([...Array(6)].map((_, q) => [Math.cos(q * Math.PI / 3) * 34 * k, Math.sin(q * Math.PI / 3) * 34 * k])) : round ? rrect(62 * k, 62 * k, 31 * k) : rrect(58 * k, 58 * k, 7 * k); const w = 2.4 * k; o.holes.push(hex ? new THREE.Path([...Array(6)].map((_, q) => new THREE.Vector2(Math.cos(q * Math.PI / 3) * (34 * k - w), Math.sin(q * Math.PI / 3) * (34 * k - w)))) : round ? circHole(31 * k - w) : rrect(58 * k - w * 2, 58 * k - w * 2, 6 * k, 0, 0, THREE.Path)); B.add(extr(o, 0.5 - i * 0.04, 0, 20), m, { p: [0, 0, zf + 0.05], led: 'y' }); }
  }
  if (c.face === 'infinity' || c.face === 'logo' || c.face === 'plain') { const t = label(c.brand.toUpperCase(), c.face === 'infinity' ? '#ffffff' : ink(body), { size: 64 }), w = Math.min(c.face === 'infinity' ? 26 : 46, 11 * t.ratio); B.add(plane(w, w / t.ratio), t.mat, { p: [0, c.face === 'plain' ? -26 : 0, (c.pump === 'dome' ? 56.2 : zf + 0.9) + (c.face === 'plain' ? 0.1 : 0)] }); }
  // ข้อต่อท่อ
  for (const s of [-1, 1]) { B.add(disc(8.2, 12, 1.5, 20), sil, { p: [W - 3, s * 13, 26], r: [0, Math.PI / 2, 0] }); }
  return { group: B.build('pump'), ports: [[W + 9, 13, 26], [W + 9, -13, 26]], H };
}

/* หม้อน้ำ: ยาวตาม x กว้างตาม y หนาตาม z ศูนย์กลางที่จุดกำเนิด ถังท้ายอยู่ฝั่ง +x */
export function radiator(B, size, white, brand = '', thick = 27) {
  const f = size % 140 === 0 ? 140 : 120, n = size / f, L = size + 34, W = f, m = paint(white ? '#e9ebee' : '#141518', 0.5);
  B.add(cbox(size + 2, W - 10, thick - 9, 0.2), finMat(), { p: [-4, 0, 0] });
  for (let i = 0; i <= 12; i++) B.add(unitBox, m, { p: [-4, (i / 12 - 0.5) * (W - 10), 0], s: [size + 2, 1.9, thick - 6] });
  for (const s of [-1, 1]) B.add(cbox(L - 6, 3, thick, 0.8), m, { p: [0, s * (W / 2 - 1.5), 0] });
  B.add(cbox(20, W, thick, 3), m, { p: [L / 2 - 10, 0, 0] }); B.add(cbox(13, W, thick, 3), m, { p: [-L / 2 + 6.5, 0, 0] });
  const t = label(brand.toUpperCase(), white ? '#6d727a' : '#aeb2b9', { size: 60 }); for (const s of [-1, 1]) B.add(plane(9 * t.ratio, 9), t.mat, { p: [0, s * (W / 2 + 0.2), 0], r: [s > 0 ? -Math.PI / 2 : Math.PI / 2, 0, 0] });
  return { L, W, f, n, thick };
}

/* ฮีตซิงก์ลม: ฐานที่ z=0 ลมวิ่งตามแกน x */
export function buildAir(c, maxH, ramTop = 50) {
  const B = new Builder(), H = Math.min(c.h, maxH), fin = isLight(c.fin) ? metal(c.fin, 0.34) : brush(c.fin, 0.42), topM = isLight(c.top) && !isLight(c.fin) ? paint(c.top) : brush(c.top, 0.4), S = c.size, led = ledMat(Z);
  const fanModel = { id: c.id, brand: c.brand, led: c.rgb ? 'hub' : 'none', glow: c.rgb, blades: c.brand === 'Noctua' ? 9 : 7, body: c.fanBody, blade: c.rgb ? '#e6e9ee' : c.blade, white: false };
  const slots = [];
  B.add(cbox(44, 44, 9, 1), copper(), { p: [0, 0, 5] }); B.add(cbox(74, 12, 4, 1), metal('#9a9ea5', 0.3), { p: [0, 0, 12] });
  for (const s of [-1, 1]) B.add(disc(3.5, 10, 0.8, 12), chrome(), { p: [s * 33, 0, 8] });
  if (c.towers === 0) {
    for (let i = 0; i < 40; i++) B.add(unitBox, fin, { p: [(i - 19.5) * 2.3, 0, 8 + (H - 34) / 2], s: [0.5, 90, Math.max(8, H - 34)] });
    slots.push({ p: [0, 0, H - 12], r: [0, 0, 0], s: S / 120 });
    if (c.rgb) B.add(revolve([[50, H - 3], [50, H + 1], [46, H + 1], [46, H - 3]], 64), led, { led: 'uv' });
  } else {
    const two = c.towers === 2, D = two ? 42 : 52, off = two ? 46 : 0, z0 = 46, n = Math.floor((H - 8 - z0) / 2.7);
    const prof = [[-D / 2, -S / 2 + 5], [-D / 2 + 5, -S / 2], [D / 2 - 5, -S / 2], [D / 2, -S / 2 + 5], [D / 2, -S * 0.17], [D / 2 - 4, 0], [D / 2, S * 0.17], [D / 2, S / 2 - 5], [D / 2 - 5, S / 2], [-D / 2 + 5, S / 2], [-D / 2, S / 2 - 5], [-D / 2, S * 0.17], [-D / 2 + 4, 0], [-D / 2, -S * 0.17]];
    const g = extr(poly(prof), 0.7, 0, 2);
    for (const t of two ? [-1, 1] : [0]) {
      for (let i = 0; i < n; i++) B.add(g, fin, { p: [t * off, 0, z0 + i * 2.7] });
      B.add(extr(poly(prof.map(([x, y]) => [x * 1.01, y * 1.01])), 3, 0.8, 2), topM, { p: [t * off, 0, H - 5] });
      for (let i = 0; i < 6; i++) { const y = (i - 2.5) * S * 0.13, x = t * off + (i % 2 ? 7 : -7); B.add(tube([[t * 5, y * 0.4, 8], [x * 0.75, y * 0.7, 18], [x, y, 38], [x, y, H * 0.6], [x, y, H - 3]], 3, 20, 8), isLight(c.fin) ? metal('#c4c7cc', 0.28) : metal(c.fin === '#17181a' ? '#1d1e21' : '#33353a', 0.3)); B.add(disc(3.2, 2.6, 1, 12), chrome(), { p: [x, y, H - 2.6] }); }
    }
    const lb = label(c.brand.toUpperCase(), ink(c.top), { size: 64 }), w = Math.min(D * 1.4, 10 * lb.ratio); B.add(plane(w, w / lb.ratio), lb.mat, { p: [two ? off : 0, 0, H - 1.7], r: [0, 0, Math.PI / 2] });
    if (c.shroud) { B.add(extr(rrect(two ? 142 : 60, S * 0.98, 8), 4, 1.4), paint(c.top, 0.4), { p: [0, 0, H - 3] }); const l2 = label(c.brand.toUpperCase(), ink(c.top), { size: 70 }); B.add(plane(12 * l2.ratio, 12), l2.mat, { p: [0, 0, H + 1.3] }); if (c.rgb) B.add(cbox(two ? 130 : 50, 3, 1.4, 0.4), led, { p: [0, S * 0.38, H + 1.4], led: 'x' }); }
    if (c.lcd) { B.add(cbox(40, 40, 3, 1), plastic('#0b0c0e'), { p: [-off, 0, H - 1] }); B.add(plane(34, 34), screenMat(lcdTexture), { p: [-off, 0, H + 0.7] }); }
    const fz = z0 + (H - z0) / 2, k = S / 120, face = [0, Math.PI / 2, 0];
    if (two) { slots.push({ p: [0, 0, fz], r: face, s: k * 0.98 }); if (c.fans > 1) slots.push({ p: [off + D / 2 + 14, 0, Math.max(fz, ramTop + S / 2 + 4)], r: face, s: k * 0.98 }); }
    else { slots.push({ p: [D / 2 + 14, 0, Math.max(fz, ramTop + S / 2 - 8)], r: face, s: k * 0.98 }); if (c.fans > 1) slots.push({ p: [-D / 2 - 14, 0, fz], r: face, s: k * 0.98 }); }
  }
  const fs = new FanSet(fanParts(fanModel, { color: 'custom', zone: Z }), slots, 'coolerfans');
  const g = B.build('air'); g.add(fs.group);
  return { group: g, fanSet: fs };
}

export function hoses(ports, ends, dirEnd, white, bulge = 46) {
  const B = new Builder(), m = white ? plastic('#e6e8eb', 0.7) : plastic('#101113', 0.75);
  ports.forEach((p, i) => { const q = ends[i], d = dirEnd; const pts = [p, [p[0] + 20, p[1], p[2] + 4], [(p[0] * 1.2 + q[0] * 0.8) / 2, (p[1] + q[1]) / 2 - 6 + i * 6, Math.max(p[2], q[2]) + bulge * (d[2] ? 0.7 : 0.5)], [q[0] + d[0] * 26, q[1] + d[1] * 26, q[2] + d[2] * 26], q]; B.add(tube(pts, 6.2, 56, 14), m); const n = new THREE.Vector3(...d); const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)); B.add(disc(8, 13, 1.4, 20), metal(white ? '#d5d8dd' : '#2a2c30', 0.35), { p: q, r: [e.x, e.y, e.z] }); });
  return B.build('hoses');
}

/* ชุดน้ำเปิด */
export function buildLoopBlock(c) {
  const B = new Builder(), m = metal(c.metal, 0.24), led = ledMat(Z), sh = c.block === 'round' ? rrect(66, 66, 33) : rrect(68, 68, 7);
  B.add(disc(27, 6, 0.6, 40), copper()); for (const a of [-1, 1]) for (const b of [-1, 1]) { B.add(cbox(30, 9, 4, 1), m, { p: [a * 33, b * 33, 8], r: [0, 0, a * b * 0.785] }); B.add(disc(4.6, 12, 1, 14), chrome(), { p: [a * 41, b * 41, 5] }); }
  B.add(extr(sh, 9, 1.4, 20), m, { p: [0, 0, 7] }); B.add(extr(c.block === 'round' ? rrect(50, 50, 25) : rrect(52, 52, 5), 4, 0.8, 20), fluid(c.coolant), { p: [0, 0, 16] });
  for (let i = 0; i < 18; i++) B.add(unitBox, m, { p: [(i - 8.5) * 1.7, 0, 20.6], s: [0.7, 30, 1.4] });
  B.add(extr(sh, 12, 2, 20), acrylic('#e2ebf5', 0.2), { p: [0, 0, 16.2] });
  const rim = c.block === 'round' ? rrect(66, 66, 33) : rrect(68, 68, 7); rim.holes.push(c.block === 'round' ? circHole(30.5) : rrect(62, 62, 5, 0, 0, THREE.Path)); B.add(extr(rim, 2, 0.4, 20), led, { p: [0, 0, 15.4], led: 'y' });
  for (const s of [-1, 1]) B.add(disc(9.5, 12, 1.4, 24), m, { p: [s * 14, 0, 28] });
  return { group: B.build('block'), ports: [[-14, 0, 40], [14, 0, 40]] };
}
export function pipes(list, coolant, metalCol) {
  const B = new Builder(), fl = fluid(coolant), gl = acrylic('#eef4fb', 0.16), m = metal(metalCol, 0.24);
  for (const pts of list) {
    B.add(rigid(pts, 5.1, 20, 12), fl); B.add(rigid(pts, 7, 20, 16), gl);
    for (const [a, b] of [[pts[0], pts[1]], [pts.at(-1), pts.at(-2)]]) { const n = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)); B.add(disc(10, 12, 1.4, 24), m, { p: a, r: [e.x, e.y, e.z] }); B.add(pipe(7.1, 10.4, 12, 14, 24), chrome(), { p: a, r: [e.x, e.y, e.z] }); }
  }
  return B.build('pipes');
}
/* ถังพักทรงกระบอก แกนตั้งตาม y */
export function buildRes(c, h) {
  const B = new Builder(), m = metal(c.metal, 0.24), up = [-Math.PI / 2, 0, 0];
  B.add(cbox(66, 40, 60, 4), m, { p: [0, 20, 0] }); B.add(disc(28, 6, 1.4, 40), m, { p: [0, 40, 0], r: up }); B.add(disc(29, 14, 2, 40), m, { p: [0, 46 + h, 0], r: up });
  B.add(revolve([[21, 0], [21, h * 0.86], [0, h * 0.86]], 40), fluid(c.coolant), { p: [0, 46, 0], r: up }); B.add(revolve([[25, 0], [25, h]], 40), acrylic('#eaf2fb', 0.18), { p: [0, 46, 0], r: up });
  B.add(revolve([[25.4, 0], [25.4, 3], [22, 3]], 48), ledMat(Z), { p: [0, 45, 0], r: up, led: 'uv' }); B.add(revolve([[25.4, h - 4], [25.4, h - 1], [22, h - 1]], 48), ledMat(Z), { p: [0, 46, 0], r: up, led: 'uv' });
  const t = label(c.brand.toUpperCase(), '#24262a', { size: 60 }); B.add(plane(Math.min(40, 10 * t.ratio), Math.min(40, 10 * t.ratio) / t.ratio), t.mat, { p: [0, 20, 30.2] });
  return B.build('res');
}
/* แผ่นกระจายน้ำอะคริลิก หันหน้า +z */
export function buildDistro(c, w, h) {
  const B = new Builder(), m = metal(c.metal, 0.24), led = ledMat(Z), fl = fluid(c.coolant);
  B.add(cbox(w, h, 6, 1.4), acrylic('#cfdbe8', 0.35)); B.add(cbox(w, h, 18, 2), acrylic('#e6eef8', 0.14), { p: [0, 0, 12] });
  const ch = (x, y, a, b) => B.add(cbox(a, b, 8, 3), fl, { p: [x, y, 9] });
  ch(-w * 0.3, 0, 12, h * 0.84); ch(0, h * 0.36, w * 0.5, 12); ch(w * 0.28, h * 0.1, 12, h * 0.5); ch(w * 0.02, -h * 0.14, w * 0.5, 12); ch(0, -h * 0.4, w * 0.6, 14);
  B.add(disc(w * 0.24, 10, 2, 40), m, { p: [w * 0.12, -h * 0.28, 20] }); B.add(disc(w * 0.2, 9, 1, 40), fl, { p: [w * 0.12, h * 0.24, 5] });
  for (const s of [-1, 1]) { B.add(cbox(3, h - 6, 3, 0.6), led, { p: [s * (w / 2 - 3), 0, 20.6], led: 'y' }); for (let i = 0; i < 6; i++) B.add(disc(3, 2, 0.6, 12), chrome(), { p: [s * (w / 2 - 9), (i / 5 - 0.5) * (h - 20), 21] }); }
  const t = label(c.brand.toUpperCase(), '#ffffff', { size: 60 }); B.add(plane(9 * t.ratio, 9), t.mat, { p: [0, h * 0.45, 21.4] });
  void rubber;
  return B.build('distro');
}
