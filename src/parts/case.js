import * as THREE from 'three';
import { Builder, cbox, disc, extr, poly, rrect, rrHole, circHole, plane, revolve, unitBox } from '../core/builder.js';
import { paint, plastic, glass, mesh, rubber, metal, dark, label, ink, chrome, wood, isLight, shade, brush, screenMat } from '../core/materials.js';
import { ledMat } from '../core/led.js';
import { lcdTexture } from '../core/lcd.js';
import { boardAnchors } from './board.js';

const Y90 = [0, Math.PI / 2, 0], X90 = [-Math.PI / 2, 0, 0];

export function buildCase(c, hex, L, form) {
  const { D, H, W, foot, dual, xR, xF, yB, yT, zG, zB, trayZ } = L, A = boardAnchors(form);
  const m = paint(hex, 0.5), inner = paint(isLight(hex) ? shade(hex, 0.93) : hex, 0.6), lite = isLight(hex), pl = plastic(lite ? '#d9dbdf' : '#111215', 0.5), led = ledMat('case'), G = glass(), y0 = foot, cy = foot + H / 2, blk = dark(), ms = mesh(shade(hex, lite ? 0.92 : 1.3), 4.4), msB = mesh(shade(hex, lite ? 0.85 : 1.2), 7);
  const F = new Builder(), side = new Builder(), front = new Builder(), top = new Builder(), back = new Builder();
  const bar = (b, mat, x0, x1, ya, yb, za, zb, r = 1.2) => b.add(cbox(x1 - x0, yb - ya, zb - za, r), mat, { p: [(x0 + x1) / 2, (ya + yb) / 2, (za + zb) / 2] });
  const xa = -D / 2, xb = D / 2, ya = y0, yb = y0 + H, za = -W / 2, zb = W / 2;
  const corner = c.chamfer ? 78 : c.curved ? 62 : 0;

  // ขาและพื้นเคส
  for (const s of [-1, 1]) for (const t of [-1, 1]) { F.add(cbox(64, foot, 26, 3), pl, { p: [s * (D / 2 - 56), foot / 2 + 1, t * (W / 2 - 26)] }); F.add(cbox(58, 3, 22, 1), rubber(), { p: [s * (D / 2 - 56), 1.5, t * (W / 2 - 26)] }); }
  const floor = [[xa, za], [xb, za], [xb, zb - corner], ...(c.curved ? arc(corner, 8).map(([u, v]) => [xb - corner + u, zb - corner + v]) : []), [xb - corner, zb], [xa, zb]];
  const slab = (b, y, t, mat, inset = 0) => b.add(extr(poly(floor.map(([x, z]) => [x * (1 - inset / D), -z * (1 - inset / W)])), t, 1), mat, { p: [0, y, 0], r: X90 });
  slab(F, ya, 5, m);
  if (dual) { F.add(plane(D - 60, L.main - 30), msB, { p: [0, yB + 1.6, (trayZ + zG) / 2], r: X90 }); }
  // แผ่นหลังเครื่อง เจาะช่องพอร์ต ช่องการ์ด พัดลม และเพาเวอร์
  const [bx, bt, bz] = L.board, rear = rrect(W, H, 2, 0, cy); void bx;
  const Zh = (z) => z; const slotTop = bt - A.pcie + 16, ioH = Math.min(form === 'ITX' ? 122 : 164, bt - 8 - slotTop);
  rear.holes.push(rrHole(47, ioH, 1, Zh(bz + 24), bt - 4 - ioH / 2));
  const slotN = form === 'ITX' ? 2 : form === 'mATX' ? 4 : 7, sh = Math.min(slotN * 20.32, slotTop - (L.floor + 6));
  rear.holes.push(rrHole(112, sh, 1, bz + 62, slotTop - sh / 2));
  if (c.slots.rear) rear.holes.push(circHole(57, L.rearFan[1], L.rearFan[0]));
  if (dual) rear.holes.push(rrHole(Math.min(86, trayZ - zB - 6), 150, 2, L.psu.p[2], L.psu.p[1])); else rear.holes.push(rrHole(148, 84, 2, L.psu.p[2], L.psu.p[1]));
  F.add(extr(rear, 3, 0.8, 24), m, { p: [xa + 3, 0, 0], r: [0, -Math.PI / 2, 0] });
  if (c.slots.rear) { F.add(new THREE.CircleGeometry(57.5, 40), msB, { p: [xa + 1.5, L.rearFan[0], L.rearFan[1]], r: [0, -Math.PI / 2, 0] }); for (const s of [-1, 1]) for (const t of [-1, 1]) F.add(disc(3, 1.6, 0.5, 8), metal('#33353a', 0.4), { p: [xa, L.rearFan[0] + s * 52.5, L.rearFan[1] + t * 52.5], r: [0, -Math.PI / 2, 0] }); }
  for (let i = 0; i * 20.32 < sh - 8; i++) { const y = slotTop - 10 - i * 20.32; if (i === 0 || i === 1) continue; F.add(cbox(1.6, 18.6, 111, 0.4), inner, { p: [xa + 3, y, bz + 62] }); for (let k = 0; k < 10; k++) F.add(cbox(2, 3, 6, 0.4), blk, { p: [xa + 2.6, y, bz + 18 + k * 9.6] }); F.add(new THREE.CylinderGeometry(3.4, 3.4, 5, 12), chrome(), { p: [xa + 6, y, bz + 116], r: [0, 0, Math.PI / 2] }); }
  // ถาดเมนบอร์ด
  const tray = rrect(D - 6, yT - yB, 1, 0, (yT + yB) / 2); F.add(extr(tray, 2, 0.3), inner, { p: [0, 0, trayZ - 2] });
  const grom = (x, y, w, h) => { F.add(extr(rrect(w, h, Math.min(w, h) / 2.4, x, y), 2.4, 0.8, 5), rubber(), { p: [0, 0, trayZ - 0.6] }); F.add(cbox(w > h ? w - 8 : 1, w > h ? 1 : h - 8, 0.6, 0.1), blk, { p: [x, y, trayZ + 2] }); };
  const gx = Math.min(L.boardR + 11, xF - 16);
  if (!(dual && L.sideX && L.sideX - 62 < gx + 7) || !L.fans.some((f) => f.at === 'side')) { for (const y of [60, 135, 210]) grom(gx, bt - y, 15, 52); } else for (const y of [100, 135]) grom(gx - 2, bt - y, 11, 30);
  grom(bx + 60, Math.min(bt + 10, yT - 7), 46, 11); for (const x of [70, 150, 215]) if (bt - 312 > L.floor + 4) grom(bx + x, bt - 313, 38, 11);
  for (const [x, y] of [[-3, -20], [A.W + 4, -30], [-3, -290]]) F.add(disc(3.2, 5, 0.6, 6), metal('#b08a4a', 0.35), { p: [bx + x, bt + y, trayZ] });
  // คานโครง
  bar(F, m, xa, xb - corner, yb - 9, yb, zb - 7, zb); bar(F, m, xa, xb - corner, ya, ya + 9, zb - 7, zb); bar(F, m, xa, xb, yb - 9, yb, za, za + 7); bar(F, m, xa, xa + 7, ya, yb, zb - 6, zb);
  bar(F, m, xb - 7, xb, yb - 9, yb, za, zb - corner); bar(F, m, xb - 7, xb, ya, ya + 9, za, zb - corner); bar(F, m, xb - 9, xb, ya, yb, za, za + 12);

  if (!dual) {
    F.add(plane(D - 8, W - 14), blk, { p: [0, ya + 5.4, 0], r: X90 });
    // ฝาครอบเพาเวอร์พร้อมช่องหน้าต่าง
    const sx1 = xF - (L.rad?.spot === 'front' ? 60 : c.slots.front ? 30 : 8), sy = L.shroud, w0 = xR + 8, w1 = xR + 172;
    bar(F, inner, xR, sx1, sy - 2, sy, trayZ, zG - 2, 0.6);
    const s = rrect(sx1 - xR, sy - yB, 1, (sx1 + xR) / 2, (sy + yB) / 2); s.holes.push(rrHole(w1 - w0, Math.min(78, sy - yB - 14), 5, (w0 + w1) / 2, (sy + yB) / 2 - 2)); F.add(extr(s, 2, 0.5, 6), inner, { p: [0, 0, zG - 4] });
    F.add(plane((sx1 - xR) * 0.5, L.main - 70), msB, { p: [xR + (sx1 - xR) * 0.4, sy + 0.5, (trayZ + zG) / 2 + 12], r: X90 });
    const t = label(c.brand.toUpperCase(), ink(hex), { size: 80, spacing: 6 }); const tw = Math.min(90, 11 * t.ratio); if (sx1 - w1 > tw + 16) F.add(plane(tw, tw / t.ratio), t.mat, { p: [(sx1 + w1) / 2, (sy + yB) / 2, zG - 1.8] });
    if (sx1 - w1 > 110) for (let i = 0; i < 2; i++) F.add(cbox(66, 5, 22, 1), pl, { p: [w1 + 60, yB + 14 + i * 26, zG - 30] });
  }

  // กระจกข้าง
  const gz = zb + 1.6, pane = (b, x0, x1, yy0, yy1) => { b.add(extr(rrect(x1 - x0, yy1 - yy0, 2.5, (x0 + x1) / 2, (yy0 + yy1) / 2), 3.4, 0.7, 4), G, { p: [0, 0, gz - 1.6] }); };
  pane(side, xa + 3, xb - corner - (c.kind === 'dual' && c.front === 'glass' ? 1 : c.front === 'glass' ? 1 : 0), ya + 4, yb - 3);
  // ขอบดำรอบกระจก
  const fr = rrect(D - corner - 4, H - 8, 2.5, (xa + xb - corner) / 2, cy); fr.holes.push(rrHole(D - corner - 22, H - 26, 2, (xa + xb - corner) / 2, cy)); side.add(extr(fr, 0.5, 0), plastic(lite ? '#e2e4e8' : '#0b0c0e', 0.3), { p: [0, 0, gz - 2.3] });

  if (c.front === 'glass') {
    const fz0 = za + (dual ? Math.max(12, trayZ - za - 4) : 6), fz1 = zb - corner - 1;
    front.add(extr(rrect(fz1 - fz0, H - 7, 2.5, (fz0 + fz1) / 2, cy), 3.4, 0.7, 4), G, { p: [xb, 0, 0], r: [0, -Math.PI / 2, 0], s: [1, 1, -1] });
    if (c.chamfer) { const w = corner * 1.414; front.add(extr(rrect(w - 2, H - 7, 2, 0, cy), 3.4, 0.7, 4), G, { p: [xb - corner / 2, 0, zb - corner / 2], r: [0, Math.PI / 4, 0] }); }
    if (c.curved) front.add(revolve([[corner + 2, 0], [corner + 2, H - 7]], 20, 0, Math.PI / 2), G, { p: [xb - corner, ya + 3.5, zb - corner], r: [-Math.PI / 2, 0, 0], s: [1, -1, 1] });
    if (dual) { const w = fz0 - za - 2; bar(front, m, xb - 2, xb + 3, ya + 2, yb - 2, za + 1, fz0 - 1); for (let i = 0; i < Math.floor((H - 80) / 7); i++) front.add(cbox(1.6, 2.6, w - 16, 0.4), blk, { p: [xb + 3.1, ya + 40 + i * 7, za + w / 2 + 1] }); }
    if (c.woodTrim) front.add(cbox(5, 26, W - 6, 1.6), wood('walnut'), { p: [xb + 3, ya + 14, 0] });
  } else {
    const w = W - 4, x = xb;
    if (c.front === 'mesh') { bar(front, m, x - 2, x + 22, yb - 20, yb, za, zb, 3); bar(front, m, x - 2, x + 22, ya, ya + 18, za, zb, 3); bar(front, m, x - 2, x + 22, ya, yb, zb - 9, zb, 3); bar(front, m, x - 2, x + 22, ya, yb, za, za + 9, 3); front.add(plane(w - 14, H - 34), mesh(shade(hex, lite ? 0.94 : 1.5), 4.2), { p: [x + 18, cy, 0], r: Y90 }); }
    if (c.front === 'wood') { bar(front, m, x - 2, x + 10, ya, yb, za, zb, 3); const n = Math.round((w - 16) / 15); for (let i = 0; i < n; i++) front.add(cbox(13, H - 28, 9.4, 2.4), wood(c.id.includes('217') || c.id.includes('flux') ? 'walnut' : lite ? 'oak' : 'walnut'), { p: [x + 16, cy, za + 9 + (i + 0.5) * (w - 14) / n] }); for (const y of [ya + 60, yb - 60]) front.add(cbox(2.4, 6, w - 16, 0.6), metal('#c49a5a', 0.3), { p: [x + 11.6, y, 0] }); front.add(plane(w - 14, H - 30), mesh(shade(hex, 1.2), 4), { p: [x + 10.6, cy, 0], r: Y90 }); }
    if (c.front === 'tri') { bar(front, m, x - 2, x + 9, ya, yb, za, zb, 3); front.add(plane(w - 12, H - 24), mesh(shade(hex, lite ? 0.94 : 1.5), 4), { p: [x + 9.6, cy, 0], r: Y90 }); const mt = mesh(shade(hex, lite ? 0.97 : 1.7), 4); const nx = 4, ny = Math.round((H - 24) / (w - 12) * 4), sx = (w - 12) / nx, syy = (H - 24) / ny, pos = []; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = [-(w - 12) / 2 + i * sx, cy - (H - 24) / 2 + j * syy], h = (p, q) => 11 + ((p * 7 + q * 13) % 5) * 2.6, P = [[a[0], a[1], h(i, j)], [a[0] + sx, a[1], h(i + 1, j)], [a[0] + sx, a[1] + syy, h(i + 1, j + 1)], [a[0], a[1] + syy, h(i, j + 1)]]; const t = (i + j) % 2 ? [0, 1, 2, 0, 2, 3] : [0, 1, 3, 1, 2, 3]; for (const k of t) pos.push(...P[k]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); g.computeVertexNormals(); front.add(g, mt, { p: [x, 0, 0], r: Y90 }); }
    if (c.front === 'bars') { bar(front, m, x - 2, x + 8, ya, yb, za, zb, 3); front.add(plane(w - 10, H - 20), mesh(shade(hex, 1.2), 4), { p: [x + 8.6, cy, 0], r: Y90 }); const n = Math.round((H - 60) / 27), md = c.name.includes('Wood') ? wood('walnut') : m; for (let i = 0; i < n; i++) { const y = ya + 34 + (i + 0.5) * (H - 60) / n; for (const s of [-1, 1]) front.add(extr(poly([[0, 0], [w / 2 - 12, 7], [w / 2 - 12, 12], [0, 6]]), 15, 2), md, { p: [x + 6, y - 6, s * 6], r: [0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0], s: s > 0 ? [1, 1, -1] : 1 }); } front.add(cbox(14, H - 34, 13, 3), m, { p: [x + 14, cy, 0] }); }
    if (c.screen) { front.add(new THREE.CylinderGeometry(52, 52, 8, 48), m, { p: [x + 22, ya + 90, 0], r: [0, 0, Math.PI / 2] }); front.add(new THREE.CircleGeometry(45, 48), screenMat(lcdTexture), { p: [x + 26.4, ya + 90, 0], r: Y90 }); }
  }
  if (c.screen && c.chamfer) { const w = corner * 1.414 - 14; front.add(cbox(w + 8, H - 26, 5, 2), plastic('#08090b', 0.25), { p: [xb - corner / 2 - 3, cy, zb - corner / 2 - 3], r: [0, Math.PI / 4, 0] }); const n = Math.floor((H - 50) / w); for (let i = 0; i < n; i++) front.add(plane(w, w), screenMat(lcdTexture, 0.9), { p: [xb - corner / 2, cy + (i - (n - 1) / 2) * w, zb - corner / 2], r: [0, Math.PI / 4, 0] }); }

  // ฝาบน
  if (c.top === 'glass') { top.add(extr(poly(floor.map(([x, z]) => [x * 0.985, -z * 0.97])), 3.4, 0.7), G, { p: [0, yb - 1, 0], r: X90 }); }
  else {
    const t = poly(floor.map(([x, z]) => [x, -z])); const wH = Math.min(W - 40, 170), zc = dual ? (trayZ + zG) / 2 : 0; t.holes.push(rrHole(D - 56 - corner * 0.3, wH - 6, 6, -6, -zc)); top.add(extr(t, 5, 1.6, 6), m, { p: [0, yb - 1, 0], r: X90 });
    top.add(plane(D - 52 - corner * 0.3, wH - 2), ms, { p: [-6, yb + 1.6, zc], r: X90 });
    for (let i = 1; i < 4; i++) top.add(cbox(3, 2, wH - 6, 0.6), m, { p: [-6 + (i / 4 - 0.5) * (D - 56), yb + 0.6, zc] });
  }
  // ปุ่มและพอร์ตหน้าเครื่อง
  const px = xb - 26, pz = dual ? za + 22 : zb - 16, py = yb + 4.2;
  F.add(disc(7.5, 1.6, 0.6, 28), brush(lite ? '#c9ccd1' : '#2a2c30', 0.35), { p: [px, py - 0.4, pz], r: X90 }); F.add(revolve([[8.8, 0], [8.8, 0.9], [7.8, 0.9]], 32), led, { p: [px, py - 0.4, pz], r: X90, led: 'uv' });
  for (let i = 0; i < 2; i++) { F.add(cbox(14, 1.2, 6.4, 0.5), chrome(), { p: [px - 28 - i * 20, py, pz] }); F.add(cbox(12, 1.5, 4.6, 0.3), plastic('#2456a8'), { p: [px - 28 - i * 20, py, pz] }); } F.add(cbox(9, 1.4, 3.4, 1), chrome(), { p: [px - 66, py, pz] }); F.add(disc(2.6, 1.2, 0.2, 14), blk, { p: [px - 80, py - 0.4, pz], r: X90 });

  // แถบไฟของเคส
  if (c.led.includes('bottom')) { F.add(cbox(D - corner - 14, 2.6, 2, 0.6), led, { p: [-corner / 2, ya + 5, zb + 0.6], led: 'x' }); if (!corner) F.add(cbox(2, 2.6, W - 14, 0.6), led, { p: [xb + 0.6, ya + 5, 0], led: 'z' }); else if (c.curved) F.add(revolve([[corner + 1.4, 0], [corner + 1.4, 2.6]], 16, 0, Math.PI / 2), ledMat('case', 'strip', { double: true }), { p: [xb - corner, ya + 6.4, zb - corner], r: X90, s: [1, -1, 1], led: 'uv' }); }
  if (c.led.includes('top')) F.add(cbox(D - corner - 14, 2.2, 2, 0.6), led, { p: [-corner / 2, yb - 5, zb + 0.6], led: 'x' });
  if (c.led.includes('back')) F.add(cbox(3, H - 60, 3, 0.8), led, { p: [xF - 8, cy, trayZ + 3], led: 'y' });
  if (c.led.includes('front')) for (const s of [-1, 1]) front.add(cbox(2.6, H - 40, 2.6, 0.8), led, { p: [xb + (c.front === 'glass' ? 1 : 22.5), cy, s * (W / 2 - 5)], led: 'y' });
  const lg = label(c.brand.toUpperCase(), lite ? '#7a7f88' : '#a4a8b0', { size: 64, spacing: 5 }); const lw = Math.min(58, 6.5 * lg.ratio); front.add(plane(lw, lw / lg.ratio), lg.mat, { p: [xb + (c.front === 'glass' ? 0.8 : c.front === 'wood' ? 23 : 22.6), ya + 5 + 4, dual ? (trayZ + zG) / 2 : 0], r: Y90 });

  // ฝาหลัง (ฝั่งตรงข้ามกระจก)
  const bp = rrect(D - 4, H - 4, 2, 0, cy), vents = dual; if (vents) { bp.holes.push(rrHole(130, H - 110, 6, xF - 92, cy)); bp.holes.push(rrHole(150, 130, 6, xR + 92, ya + 96)); }
  back.add(extr(bp, 2.4, 0.8, 5), m, { p: [0, 0, za - 2] });
  if (vents) { back.add(plane(134, H - 106), ms, { p: [xF - 92, cy, za - 0.6], r: [0, Math.PI, 0] }); back.add(plane(154, 134), ms, { p: [xR + 92, ya + 96, za - 0.6], r: [0, Math.PI, 0] }); }
  const lb = label(c.name.toUpperCase(), lite ? '#9ba0a8' : '#5a5e66', { size: 60, spacing: 4 }), bw = Math.min(150, 9 * lb.ratio); back.add(plane(bw, bw / lb.ratio), lb.mat, { p: [-20, yb - 30, za - 2.2], r: [0, Math.PI, 0] });
  for (const y of [ya + 30, yb - 30]) back.add(new THREE.CylinderGeometry(5, 5, 6, 16), brush('#2c2e32', 0.4), { p: [xa - 3, y, za + 6], r: [0, 0, Math.PI / 2] });
  // สายหลังถาดในห้องหลัง
  if (dual) for (let i = 0; i < 9; i++) { const y = ya + 180 + i * 5; F.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(xR + 150, ya + 90 + i * 4, za + 22 + i * 2), new THREE.Vector3(xR + 200 + i * 6, y, za + 26 + (i % 3) * 5), new THREE.Vector3(L.boardR - 20 + i * 3, bt - 200 + i * 8, za + 24), new THREE.Vector3(L.boardR + 4, bt - 120 + i * 4, trayZ - 8)]), 20, 2.6, 6), rubber()); }
  void unitBox;
  const g = new THREE.Group(); g.name = 'case';
  const mk = (b, n, ex) => { const q = b.build(n); q.userData.ex = ex; g.add(q); return q; };
  return { group: g, frame: mk(F, 'frame', [0, 0, 0]), side: mk(side, 'side', [0, 0, 260]), front: mk(front, 'front', [300, 0, 0]), top: mk(top, 'top', [0, 250, 0]), back: mk(back, 'back', [0, 0, -220]) };
}
const arc = (r, n) => [...Array(n - 1)].map((_, i) => { const a = (i + 1) / n * Math.PI / 2; return [Math.cos(a) * r, Math.sin(a) * r]; });
