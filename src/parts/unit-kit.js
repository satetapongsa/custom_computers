import * as THREE from 'three';
import { Builder, cbox, disc, extr, rrect, plane, bladesGeo, revolve } from '../core/builder.js';
import { plastic, metal, dark, label, pcbMat, gold, copper, chrome, finMat, carbon, gloss, alu, calm, clipShadow } from '../core/materials.js';

/* ชิ้นส่วนที่โน้ตบุ๊กและ Mac ใช้ร่วมกัน หน่วยมิลลิเมตร แกน y ชี้ขึ้น */
export const UP = [-Math.PI / 2, 0, 0], DOWN = [Math.PI / 2, 0, 0];
let sh; export const shadow = (B, w, d, p) => B.add(plane(w * 1.5, d * 1.5), sh ||= clipShadow('desk', 0.7), { p, r: UP });
/* แผ่นรูปทรงอิสระวางราบ พร้อมพิกัดลาย 0..1 ตามกรอบ */
export function sheet(shape, w, h, seg = 8) { const g = new THREE.ShapeGeometry(shape, seg), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / w + 0.5, P.getY(i) / h + 0.5); return g; }
export const surf = (hex, finish, isMetal) => (finish === 'carbon' ? carbon() : finish === 'gloss' ? gloss(calm(hex, 0.72)) : finish === 'matte' ? plastic(calm(hex, 0.72), 0.78) : finish === 'metal' || isMetal ? alu(hex) : plastic(calm(hex, 0.72), 0.52));
/* ตัวหนังสือวางราบ อ่านจากด้านหน้า */
export function flatText(B, text, color, h, p, o = {}) { const l = label(text, color, { size: 64, weight: 600 }), H = o.max ? Math.min(h, o.max / l.ratio) : h; B.add(plane(H * l.ratio, H), l.mat, { p, r: o.r || UP }); return H * l.ratio; }

export function pcb(B, shape, w, d, color, p = [0, 0, 0]) { B.add(extr(shape, 1.2, 0.2, 10), plastic(color, 0.5), { p, r: UP }); B.add(sheet(shape, w, d), pcbMat(color, Math.round(w / 10) * 10, Math.round(d / 10) * 10), { p: [p[0], p[1] + 1.22, p[2]], r: UP }); }
/* ชิปบนฐานรอง: ฐาน ขอบ ตัวเก็บประจุรอบ และหน้าชิปเงา */
export function chip(B, [x, y, z], [w, d], [dw, dd], text, { sub = '#17402f', cap = true, sec = '' } = {}) {
  B.add(cbox(w, 1, d, 0.2), plastic(sub, 0.4), { p: [x, y + 0.5, z] }); B.add(cbox(dw, 0.9, dd, 0.15), metal('#4a5060', 0.1), { p: [x, y + 1.4, z] });
  if (cap) for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { B.add(cbox(1.5, 0.7, 0.8, 0.1), metal('#b79c6a', 0.4), { p: [x + (i - 4) * w * 0.09, y + 1.2, z + s * (d / 2 - 2)] }); if (i < 6) B.add(cbox(0.8, 0.7, 1.5, 0.1), metal('#8f949d', 0.4), { p: [x + s * (w / 2 - 2), y + 1.2, z + (i - 2.5) * d * 0.12] }); }
  if (text) flatText(B, text, '#cfd6e2', Math.min(dd * 0.3, 5), [x, y + 1.9, z - (sec ? dd * 0.14 : 0)], { max: dw * 0.86 }); if (sec) flatText(B, sec, '#8f98a8', Math.min(dd * 0.18, 3), [x, y + 1.9, z + dd * 0.2], { max: dw * 0.8 });
}
/* ชิปหน่วยความจำสีดำ */
export function mem(B, [x, y, z], [w, d], text = '', r = 0) { B.add(cbox(w, 1.1, d, 0.15), plastic('#0f1013', 0.42), { p: [x, y + 0.55, z], r: [0, r, 0] }); if (text) flatText(B, text, '#8a909c', Math.min(d, w) * 0.2, [x, y + 1.13, z], { max: w * 0.8, r: [-Math.PI / 2, 0, r] }); }
/* ภาคจ่ายไฟ: ขดลวดกับตัวเก็บประจุเรียงแถว */
export function vrm(B, [x, y, z], n, step, vert = false) { for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) * step, a = vert ? [x, z + q] : [x + q, z]; B.add(cbox(6.6, 3, 6.6, 0.5), plastic('#3a3d44', 0.45), { p: [a[0], y + 1.5, a[1]] }); B.add(cbox(3.6, 1, 3.4, 0.1), plastic('#0e0f12'), { p: vert ? [a[0] + 7.4, y + 0.5, a[1]] : [a[0], y + 0.5, a[1] + 7.4] }); } }
export function sodimm(B, [x, y, z], text) { B.add(cbox(67.6, 1.1, 30, 0.1), plastic('#10321f', 0.45), { p: [x, y + 2.6, z] }); for (let i = 0; i < 4; i++) B.add(cbox(9.6, 1.1, 12, 0.15), plastic('#0f1013', 0.42), { p: [x - 25 + i * 16.6, y + 3.7, z - 4] }); B.add(plane(48, 9), plastic('#d5d8dd', 0.7), { p: [x, y + 4.3, z - 4], r: UP }); flatText(B, text, '#1b1d22', 5.4, [x, y + 4.36, z - 4], { max: 44 }); for (let i = 0; i < 28; i++) B.add(cbox(1.5, 0.2, 2.6, 0.02), gold(), { p: [x - 30 + i * 2.22, y + 3.2, z + 13.4] }); B.add(cbox(74, 4, 6, 0.6), plastic('#0c0d10', 0.5), { p: [x, y + 2, z + 17] }); for (const s of [-1, 1]) B.add(cbox(1.6, 3.4, 30, 0.3), metal('#b9bdc5', 0.3), { p: [x + s * 35.6, y + 2, z] }); }
export function m2(B, [x, y, z], len, text, sub = '') { B.add(cbox(len, 0.9, 22, 0.1), plastic('#111317', 0.4), { p: [x, y + 2, z] }); const n = len > 60 ? 3 : 1; for (let i = 0; i < n; i++) B.add(cbox(13, 1.1, 15, 0.15), plastic('#0a0b0d', 0.35), { p: [x - len / 2 + 14 + i * 20, y + 3, z] }); B.add(plane(len * 0.72, 13), plastic('#1f2530', 0.5), { p: [x - len * 0.06, y + 3.6, z], r: UP }); flatText(B, text, '#eceef2', 5, [x - len * 0.06, y + 3.66, z - (sub ? 2.2 : 0)], { max: len * 0.6 }); if (sub) flatText(B, sub, '#97a0b0', 2.8, [x - len * 0.06, y + 3.66, z + 3.6], { max: len * 0.6 }); B.add(cbox(5, 3.6, 24, 0.4), plastic('#0c0d10'), { p: [x + len / 2 + 1, y + 1.8, z] }); B.add(disc(2.6, 1.2, 0.3, 14), chrome(), { p: [x - len / 2, y + 2.2, z], r: UP }); }
export const screw = (B, p, r = 1.8) => B.add(disc(r, 0.7, 0.2, 10), metal('#7d828c', 0.3), { p, r: UP });
/* พัดลมโบลเวอร์: ตัวเรือนเป็นส่วนหนึ่งของชั้น ใบพัดแยกออกมาให้หมุนได้ */
export function blower(B, root, [x, y, z], R, h, { hub = '#1b1d22', text = '', blades = 37 } = {}) {
  B.add(revolve([[R - 1.5, 0], [R + 1.5, 0], [R + 1.5, h], [R - 6, h], [R - 6, h - 0.8], [R - 1.5, h - 0.8], [R - 1.5, 0]], 56), plastic('#17181c', 0.5), { p: [x, y, z], r: UP }); B.add(disc(R, 0.6, 0.1, 40), dark(), { p: [x, y, z], r: UP });
  const b = new Builder(); b.add(bladesGeo({ hub: R * 0.42, tip: R - 3, count: blades, depth: h * 1.5, sweep: 0.32, fill: 0.34, th: 0.25 }), plastic('#25282f', 0.45), { p: [0, 0, 0] }); b.add(disc(R * 0.43, h * 0.86, 0.6, 32), plastic(hub, 0.4), { p: [0, 0, -h * 0.4] }); if (text) { const l = label(text, '#8f97a6', { size: 60 }), w = Math.min(R * 0.6, 4 * l.ratio); b.add(plane(w, w / l.ratio), l.mat, { p: [0, 0, h * 0.47] }); }
  const g = b.build('rotor'), o = new THREE.Group(); o.position.set(x, y + h * 0.5, z); o.rotation.x = -Math.PI / 2; o.add(g); root.add(o); return g;
}
export function fins(B, [x, y, z], w, h, d) { B.add(cbox(w, h, d, 0.4), finMat(), { p: [x, y + h / 2, z] }); B.add(cbox(w + 1, 0.8, d + 0.8, 0.2), copper(), { p: [x, y + h, z] }); }
/* พอร์ตด้านข้างหรือด้านหลัง: n คือแนวที่หันออก */
export const PORT = { c: [9, 3.2], a: [13.6, 6], hdmi: [15, 5.4], audio: [4.6, 4.6], sd: [24.5, 2.8], lan: [13, 9], mag: [17, 3.6], dc: [13, 6], tb: [9, 3.2], power: [15, 9], lock: [6, 3] };
export function port(B, kind, [x, y, z], ry, maxH = 20) {
  const [w, h0] = PORT[kind], h = Math.min(h0, maxH); B.at([x, y, z], [0, ry, 0], (b) => {
    if (kind === 'audio') { b.add(disc(h / 2, 0.2, 0.05, 20), metal('#6f747d', 0.3)); b.add(disc(h / 2 - 0.8, 0.3, 0.05, 18), dark()); return; }
    const r = kind === 'c' || kind === 'tb' || kind === 'mag' || kind === 'power' ? h / 2 : 0.6; b.add(extr(rrect(w + 0.7, h + 0.7, r + 0.3), 0.2, 0.05, 6), metal('#8f949d', 0.3)); b.add(extr(rrect(w, h, r), 0.3, 0.05, 6), dark());
    if (kind === 'c' || kind === 'tb') b.add(cbox(w - 3, 0.7, 0.2, 0.05), metal('#5a5f6a', 0.4), { p: [0, 0, 0.35] }); if (kind === 'a' || kind === 'hdmi') b.add(cbox(w - 3, 1.6, 0.2, 0.05), plastic(kind === 'a' ? '#2f6fd0' : '#26282d'), { p: [0, kind === 'a' ? h * 0.16 : 0, 0.35] }); if (kind === 'mag') for (let i = -2; i <= 2; i++) b.add(disc(0.7, 0.2, 0.05, 10), gold(), { p: [i * 2.4, 0, 0.3] }); if (kind === 'sd') b.add(cbox(w - 2, 0.8, 0.2, 0.05), metal('#3a3e46', 0.5), { p: [0, 0, 0.3] }); if (kind === 'power') for (const [a, c] of [[-3.4, 0], [3.4, 0]]) b.add(disc(1, 0.2, 0.05, 10), metal('#8f949d'), { p: [a, c, 0.3] });
  });
}
/* รูปผลแอปเปิลอย่างง่าย สูงหนึ่งหน่วย */
export function appleShape(h) {
  const k = h / 100, s = new THREE.Shape(), P = (f, ...a) => s[f](...a.map((v) => v * k)); P('moveTo', 0, 22); P('bezierCurveTo', 12, 30, 30, 30, 38, 16); P('bezierCurveTo', 22, 7, 22, -16, 42, -24); P('bezierCurveTo', 36, -42, 24, -52, 14, -50); P('bezierCurveTo', 6, -48, -6, -48, -14, -50); P('bezierCurveTo', -30, -52, -46, -20, -42, 4); P('bezierCurveTo', -38, 28, -14, 30, 0, 22);
  const l = new THREE.Shape(), Q = (f, ...a) => l[f](...a.map((v) => v * k)); Q('moveTo', 0, 28); Q('bezierCurveTo', 0, 42, 8, 50, 20, 52); Q('bezierCurveTo', 20, 38, 12, 29, 0, 28); return [s, l];
}
