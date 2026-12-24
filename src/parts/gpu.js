import * as THREE from 'three';
import { Builder, cbox, disc, extr, poly, rrect, circHole, rrHole, plane, unitBox, revolve, bladesGeo } from '../core/builder.js';
import { plastic, metal, brush, paint, label, gold, dark, chrome, isLight, ink, shade, pcbMat, mesh, acrylic, fluid, copper, screenMat } from '../core/materials.js';
import { ledMat } from '../core/led.js';
import { textTexture } from '../core/textures.js';
import { lcdTexture } from '../core/lcd.js';

/* พิกัดการ์ด: x ยาวจากช่องหลังเครื่อง, y สูงจากขอบ PCIe, z หนา (0 = แบ็กเพลต, T = หน้าพัดลม) */
export function gpuDims(card, chip, water) {
  let L = card.len, T = card.thick, fans = card.fans;
  if (!card.only && !card.style) { const k = [0.82, 0.9, 0.97, 1][chip.size]; if (fans >= 3) L = Math.round(L * k); T = Math.round(T * [0.78, 0.86, 0.95, 1][chip.size]); if (chip.size === 0 && fans === 3 && card.twoFanMax) fans = 2; }
  const Hc = T > 64 ? 146 : T > 54 ? 138 : T > 44 ? 128 : 118;
  if (water) return { L: Math.min(L, 285), T: 30, H: 132, fans: 0 };
  return { L, T, H: card.style === 'fe50' ? 137 : Hc, fans };
}

function rotorGeo(R, o = {}) { return bladesGeo({ hub: R * 0.34, tip: R * 0.955, count: o.count || 11, depth: 9, sweep: 0.62, fill: 0.78, dir: -1, th: 0.6 }); }

export function buildGpu(card, chip, { water = null, zone = 'gpu' } = {}) {
  const D = gpuDims(card, chip, water), { L, T, H } = D, B = new Builder(), rotors = [];
  const body = paint(card.body, 0.44), pl = plastic(card.body, 0.4), pl2 = plastic(shade(card.body, isLight(card.body) ? 0.86 : 1.5), 0.42), ac = brush(card.accent, 0.42), led = ledMat(zone), lite = isLight(card.body), al = metal('#a7abb2', 0.38), blk = dark();
  const has = (k) => card.led.includes(k);

  // แผ่นวงจร ขา PCIe แผ่นยึดหลังเครื่อง
  const pcbL = Math.min(L - 8, card.style === 'fe50' ? 170 : L * 0.86);
  B.add(cbox(pcbL, H - 26, 1.6, 0.2), pcbMat('#0c0d0f', 150, 100), { p: [pcbL / 2 + 2, (H - 26) / 2 + 6, 7] });
  B.add(cbox(84, 12, 1.5, 0.1), pcbMat('#0c0d0f', 150, 100), { p: [88, 1, 7] }); B.add(cbox(82, 8, 1.7, 0.1), gold(), { p: [88, -1.5, 7] });
  bracket(B, T);

  if (water) return waterblock(B, card, chip, D, water, zone);

  const fe = card.style, fc = [];
  const n = D.fans === 4 ? 3 : D.fans, pad = 7;
  const sp = (L - pad * 2) / n, R = Math.min(H / 2 - ({ angular: 9.4, curvy: 10.8 }[card.shape] || 5.5), sp / 2 - 3); // เผื่อขอบลบมุมไม่ให้รูพัดลมชนกันหรือชนขอบ
  for (let i = 0; i < n; i++) fc.push(pad + sp * (i + 0.5));
  const cy = H / 2;

  // ครีบระบายความร้อนและท่อฮีตไปป์
  const z0 = 10, z1 = T - 11, fn = Math.floor((L - 14) / 2.6);
  for (let i = 0; i < fn; i++) B.add(unitBox, al, { p: [9 + i * 2.6, cy, (z0 + z1) / 2], s: [0.45, H - 9, z1 - z0] });
  for (let i = 0; i < 6; i++) B.add(new THREE.CylinderGeometry(3, 3, L - 22, 10), copper(), { p: [L / 2, 16 + i * ((H - 32) / 5), z0 + 5 + (i % 2) * 5], r: [0, 0, Math.PI / 2] });

  // โครงร่างฝาครอบ
  const out = {
    angular: [[0, 6], [8, 0], [L * 0.3, 0], [L * 0.33, 4], [L * 0.62, 4], [L * 0.65, 0], [L - 12, 0], [L, 14], [L, H - 24], [L - 14, H], [L * 0.7, H], [L * 0.67, H - 4], [L * 0.36, H - 4], [L * 0.33, H], [6, H], [0, H - 8]],
    round: null, block: [[0, 3], [3, 0], [L - 3, 0], [L, 3], [L, H - 3], [L - 3, H], [3, H], [0, H - 3]],
    curvy: null,
  }[card.shape];
  const mkShape = (inset = 0, P = THREE.Shape) => {
    if (out) { const pts = out.map(([x, y]) => new THREE.Vector2(L / 2 + (x - L / 2) * (1 - inset * 2 / L), cy + (y - cy) * (1 - inset * 2 / H))); return new P(pts); }
    if (card.shape === 'round') return rrect(L - inset * 2, H - inset * 2, 20 - inset, L / 2, cy, P);
    const s = new P(), a = inset, h = H - a, l = L - a; s.moveTo(a + 10, a); s.bezierCurveTo(L * 0.25, a + 7, L * 0.36, a + 7, L * 0.5, a); s.bezierCurveTo(L * 0.64, a + 7, L * 0.75, a + 7, l - 12, a);
    s.quadraticCurveTo(l, a, l, a + 14); s.lineTo(l, h - 14); s.quadraticCurveTo(l, h, l - 12, h); s.bezierCurveTo(L * 0.75, h - 7, L * 0.64, h - 7, L * 0.5, h); s.bezierCurveTo(L * 0.36, h - 7, L * 0.25, h - 7, a + 10, h); s.quadraticCurveTo(a, h, a, h - 12); s.lineTo(a, a + 12); s.quadraticCurveTo(a, a, a + 10, a); return s;
  };

  if (fe === 'fe50') { fe50(); } else if (fe === 'fe40') { fe40(); } else {
    const wall = mkShape(0); wall.holes.push(mkShape(3.2, THREE.Path));
    const depth = Math.max(16, T * 0.6);
    B.add(extr(wall, depth, 0.8, 12), body, { p: [0, 0, T - 7 - depth] });
    const face = mkShape(0.4); for (const x of fc) face.holes.push(circHole(R + 0.6, x, cy));
    B.add(extr(face, 8, 1.8, 20), pl, { p: [0, 0, T - 8.4] });
    for (const x of fc) { B.add(revolve([[R + 0.6, T - 1.4], [R + 0.6, T - 16]], 56), plastic(shade(card.body, 0.75), 0.5), { p: [x, cy, 0] }); }
    decorate();
    fc.forEach((x, i) => fanAt(x, cy, T - 9.4, R, i % 2 ? -1 : 1));
  }

  /* พัดลมหนึ่งตัวบนการ์ด */
  function fanAt(x, y, z, r, dir = 1, back = false) {
    for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + 0.5; B.add(cbox(r, 4, 2, 0.5), pl, { p: [x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, z + (back ? 9 : -9)], r: [0, 0, a] }); }
    const K = new Builder();
    K.add(rotorGeo(r, { count: fe ? 7 : card.shape === 'curvy' ? 11 : 9 }), plastic(lite ? '#f1f2f4' : '#212327', 0.32));
    if (!fe || fe === 'fe50') K.add(revolve([[r * 0.95, -4.4], [r * 0.985, -4.4], [r * 0.985, 4.4], [r * 0.95, 4.4], [r * 0.95, -4.4]], 48), plastic(lite ? '#f1f2f4' : '#212327', 0.32));
    K.add(revolve([[0, -5], [r * 0.36, -5], [r * 0.36, 4], [r * 0.32, 5.6], [0, 5.6]], 32), plastic(lite ? '#e4e6ea' : '#17181b', 0.3));
    K.add(revolve([[r * 0.27, 5.65], [r * 0.27, 6], [r * 0.24, 6], [r * 0.24, 5.65]], 32), metal(card.accent, 0.3));
    const t = label((fe ? 'RTX' : (card.label || card.brand).split(' ')[0]).toUpperCase(), lite ? '#5a5e66' : '#d4d7dc', { size: 56 }), w = Math.min(r * 0.42, 9 * t.ratio);
    K.add(plane(w, w / t.ratio), t.mat, { p: [0, 0, 6.2] });
    const g = K.build('gpufan'); g.position.set(x, y, z); if (back) g.rotation.y = Math.PI; g.userData.dir = dir; g.children.forEach((c) => c.updateMatrix()); rotors.push(g);
  }
  /* ช่องว่างสามเหลี่ยมระหว่างวงพัดลม คำนวณให้พอดีส่วนโค้ง */
  function gap(i, sgn, inset = 2, lo = 0.42) {
    const left = i > 0 ? fc[i - 1] : null, right = i < n ? fc[i] : null, Y0 = R * lo, Y1 = H / 2 - 4.5, pts = [], back = [];
    for (let k = 0; k <= 8; k++) {
      const dy = Y0 + (Y1 - Y0) * k / 8, half = dy < R + inset ? Math.sqrt(Math.max(0, (R + inset) ** 2 - dy * dy)) : 0;
      let a = left === null ? 4.5 : left + half, b = right === null ? L - 4.5 : right - half; const cap = R * 0.72; const mid = left === null ? 0 : right === null ? L : (left + right) / 2;
      a = Math.max(a, mid - cap); b = Math.min(b, mid + cap);
      if (b - a < 1) continue; pts.push([a, cy + sgn * dy]); back.push([b, cy + sgn * dy]);
    }
    const all = [...pts, ...back.reverse()]; return all.length > 4 ? all : null;
  }
  function gaps(mat, h, o = {}, z = T - 0.6) { for (let i = o.ends ? 0 : 1; i <= (o.ends ? n : n - 1); i++) for (const s of [-1, 1]) { const g = gap(i, s, o.inset ?? 2, o.lo ?? 0.42); if (g) B.add(extr(poly(g), h, o.b ?? 0.7, 6), mat, { p: [0, 0, z], led: 'x' }); } }

  function decorate() {
    const mids = []; for (let i = 1; i < n; i++) mids.push((fc[i - 1] + fc[i]) / 2);
    const f = card.face;
    if (f === 'slash') {
      gaps(ac, 2.2);
      for (const x of mids) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) B.add(cbox(1.7, R * 0.42, 1.2, 0.3), has('slash') ? led : blk, { p: [x - 8 + k * 6, cy + s * R * 0.84, T + 1.8], r: [0, 0, -0.5 * s], led: k / 3 });
      for (const s of [-1, 1]) B.add(extr(poly([[0, 0], [R * 0.5, 0], [R * 0.3, 7], [0, 7]]), 2, 0.6), pl2, { p: [6, s > 0 ? H - 12 : 5, T - 0.5] });
    } else if (f === 'claw') {
      gaps(pl2, 1.8, { inset: 2 }); gaps(ac, 1.4, { inset: 6, lo: 0.62 }, T + 1);
      if (has('slash')) for (const x of mids) for (const s of [-1, 1]) for (const q of [-1, 1]) B.add(cbox(2.2, R * 0.46, 1.4, 0.4), led, { p: [x + q * 7, cy + s * R * 0.82, T + 2.3], r: [0, 0, q * s * 0.42], led: 0.5 + q * 0.3 });
      if (has('bar')) for (const x of mids) B.add(cbox(R * 0.7, 2.4, 1.4, 0.4), led, { p: [x, H - 9, T + 2.2], led: 'x' });
    } else if (f === 'brushed') {
      gaps(ac, 2.6, { inset: 1.2, ends: true }); 
      for (const x of mids) for (const s of [-1, 1]) B.add(extr(poly([[-1.6, 0], [1.6, 0], [4, R * 0.5], [-4, R * 0.5]]), 1.4, 0.3), led, { p: [x, cy + s * R * 0.58, T + 1.8], r: [0, 0, s < 0 ? Math.PI : 0], led: 0.5 });
    } else if (f === 'wing') {
      gaps(ac, 2, { inset: 3 });
      for (const x of mids) for (const s of [-1, 1]) for (const q of [-1, 1]) B.add(cbox(2.6, R * 0.52, 1.8, 0.6), pl2, { p: [x + q * R * 0.26, cy + s * R * 0.9, T + 1.4], r: [0, 0, q * s * 0.9] });
    } else if (f === 'rugged') {
      gaps(pl2, 2.2); for (const x of [8, ...mids, L - 8]) for (const s of [-1, 1]) { B.add(disc(3.4, 2.6, 0.7, 6), ac, { p: [x, cy + s * (H / 2 - 9), T] }); }
      for (const s of [-1, 1]) B.add(cbox(L * 0.24, 3, 1.4, 0.4), ac, { p: [L * 0.5, cy + s * (H / 2 - 3), T - 0.4] });
    } else if (f === 'flow') {
      for (const x of fc) B.add(new THREE.TorusGeometry(R + 2, 1.3, 6, 56), pl2, { p: [x, cy, T - 0.2] }); gaps(ac, 1.6, { inset: 7, lo: 0.6 });
    } else if (f === 'crystal') {
      for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const g = gap(i, s, 1.5, 0.3); if (!g) continue; const m = g.reduce((a, p) => [a[0] + p[0] / g.length, a[1] + p[1] / g.length], [0, 0]); for (let k = 0; k < g.length; k++) { const p = g[k], q = g[(k + 1) % g.length]; const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(p[0], p[1], T), new THREE.Vector3(q[0], q[1], T), new THREE.Vector3(m[0], m[1], T + 6 + (k % 3) * 1.4)]); geo.computeVertexNormals(); geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2)); if (geo.attributes.normal.getZ(0) < 0) { geo.setIndex([0, 2, 1]); geo.deleteAttribute('normal'); geo.computeVertexNormals(); } B.add(geo, led, { led: p[0] / L }); } }
    } else if (f === 'mesh') { gaps(ac, 1.4, { inset: 3 }); for (const x of mids) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) B.add(cbox(R * (0.6 - k * 0.12), 1.2, 0.8, 0.2), blk, { p: [x, cy + s * (H / 2 - 8 - k * 4), T + 1] }); }
    else if (f === 'gear') { for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, x = fc[(n / 2) | 0]; B.add(cbox(6, 7, 2.6, 0.7), ac, { p: [x + Math.cos(a) * (R + 1.5), cy + Math.sin(a) * (R + 1.5), T - 0.4], r: [0, 0, a] }); } gaps(pl2, 1.6, { inset: 7 }); }
    else if (f === 'red') { gaps(pl2, 1.4); for (const s of [-1, 1]) for (const k of [0, 1]) B.add(cbox(L * 0.94, 1.4, 1.2, 0.3), ac, { p: [L / 2, cy + s * (H / 2 - 4 - k * 4), T] }); }
    else { gaps(pl2, 1.3); for (const x of mids) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) B.add(cbox(R * 0.62 - k * 8, 1.2, 1, 0.3), ac, { p: [x, cy + s * (H / 2 - 7 - k * 4.5), T + 1.1] }); }
    if (has('ring')) for (const x of fc) B.add(revolve([[R + 3.6, T - 0.8], [R + 3.6, T + 0.9], [R + 0.7, T + 0.4], [R + 0.7, T - 3]], 64), led, { p: [x, cy, 0], led: 'uv' });
    if (has('bar') && f !== 'claw') for (const x of mids) B.add(cbox(3, H * 0.34, 1.6, 0.5), led, { p: [x, cy, T + 0.4], led: 'y' });
    if (has('corner')) B.add(extr(poly([[0, 0], [22, 0], [16, 4], [0, 4]]), 1.6, 0.4), led, { p: [L - 34, H - 10, T], led: 'x' });
  }

  function rows(x0, x1, z, dz) { for (let i = 0; i < (x1 - x0) / 5; i++) B.add(cbox(1.3, H - 22, dz, 0.3), blk, { p: [x0 + i * 5, cy, z] }); }
  function fe50() {
    const r = H / 2 - 9, a = L * 0.245, b = L * 0.755, fr = metal('#77797c', 0.34), bk = paint('#1b1c1e', 0.4);
    const f = rrect(L, H, 9, L / 2, cy); f.holes.push(circHole(r + 1, a, cy), circHole(r + 1, b, cy));
    B.add(extr(f, 4, 1, 24), bk, { p: [0, 0, T - 4] });
    const rim = rrect(L, H, 9, L / 2, cy); rim.holes.push(rrHole(L - 7, H - 7, 6, L / 2, cy)); B.add(extr(rim, T - 2, 1.4, 8), fr, { p: [0, 0, 1] });
    for (const s of [1, -1]) for (const q of [1, -1]) { B.add(extr(poly([[0, -4], [H * 0.62, -4], [H * 0.62, 4], [0, 4]]), 3, 1), fr, { p: [L / 2, cy, T - 1.4], r: [0, 0, s * 0.96 + (q > 0 ? 0 : Math.PI)] }); if (has('x')) B.add(cbox(1.6, H * 0.4, 1.2, 0.3), led, { p: [L / 2 + q * 12 * s, cy + q * H * 0.22, T + 1.8], r: [0, 0, -s * 0.6], led: 0.5 }); }
    fanAt(a, cy, T - 7, r, 1); fanAt(b, cy, T - 7, r, -1);
  }
  function fe40() {
    const r = H / 2 - 8, x1 = L * 0.24, x2 = L * 0.76, fr = metal(card.accent, 0.34), bk = paint('#17181a', 0.42);
    const f = rrect(L, H, 8, L / 2, cy); f.holes.push(circHole(r + 1, x1, cy)); f.holes.push(rrHole(L * 0.44, H - 16, 4, x2, cy));
    B.add(extr(f, 5, 1.2, 24), bk, { p: [0, 0, T - 5] });
    const rim = rrect(L, H, 8, L / 2, cy); rim.holes.push(rrHole(L - 7, H - 7, 6, L / 2, cy)); B.add(extr(rim, T - 2, 1.4, 8), fr, { p: [0, 0, 1] });
    rows(L * 0.55, L - 9, T - 3, 4);
    for (const s of [1, -1]) B.add(extr(poly([[0, 0], [9, 0], [9 + H * 0.36, H * 0.5], [H * 0.36, H * 0.5]]), 3, 1), fr, { p: [L * 0.46, cy, T - 1.4], r: s > 0 ? [0, 0, 0] : [Math.PI, 0, 0] });
    if (has('x')) B.add(cbox(2, H * 0.5, 1.4, 0.3), led, { p: [L * 0.505, cy, T + 0.8], led: 'y' });
    fanAt(x1, cy, T - 8, r, 1); fanAt(x2, cy, 7, r, 1, true);
  }

  // แบ็กเพลตโลหะ มีช่องลมทะลุด้านท้าย
  const vent = fe === 'fe50' ? null : rrHole(L * 0.24, H - 34, 5, L * 0.84, cy);
  const bp = rrect(L - 2, H - 3, 6, L / 2, cy); if (fe === 'fe40') bp.holes.push(circHole(H / 2 - 7, L * 0.76, cy)); else if (fe === 'fe50') bp.holes.push(rrHole(L * 0.4, H - 16, 6, L * 0.245, cy), rrHole(L * 0.4, H - 16, 6, L * 0.755, cy)); else bp.holes.push(vent);
  B.add(extr(bp, 2.4, 0.8, 12), lite ? paint(card.body, 0.4) : brush(shade(card.body, 1.25), 0.48), { p: [0, 0, -0.4] });
  if (fe === 'fe50') { for (const x of [0.245, 0.755]) for (let i = 0; i < 22; i++) B.add(cbox(1.4, H - 18, 3, 0.3), blk, { p: [L * x - L * 0.19 + i * L * 0.018, cy, 1.6] }); }
  else if (D.fans === 4) { fanAt(L * 0.84, cy, 4.5, H / 2 - 20, 1, true); }
  else if (!fe) for (let i = 0; i < 10; i++) B.add(cbox(2, H - 32, 2, 0.4), body, { p: [L * 0.735 + i * L * 0.0235, cy, 1], r: [0, 0, 0.12] });
  for (const [x, y] of [[10, 12], [10, H - 12], [L * 0.32, 14], [L * 0.32, H - 14], [L * 0.62, 14], [L * 0.62, H - 14]]) B.add(disc(2.6, 1.2, 0.4, 10), chrome(), { p: [x, y, -0.4], r: [Math.PI, 0, 0] });
  const cardLabel = chip.vendor === 'AMD' && /GEFORCE/.test(card.label) ? 'RADEON' : card.label;
  const bt = label(cardLabel, lite ? '#7b8089' : '#c9ccd3', { size: 90, spacing: 4 }), bw = Math.min(L * 0.5, 26 * bt.ratio);
  B.add(plane(bw, bw / bt.ratio), bt.mat, { p: [L * 0.36, cy + 6, -0.6], r: [Math.PI, 0, 0] });
  const ct = label(chip.name.toUpperCase(), lite ? '#8a8f98' : '#8f949d', { size: 60, weight: 600 }), cw = Math.min(L * 0.42, 9 * ct.ratio);
  B.add(plane(cw, cw / ct.ratio), ct.mat, { p: [L * 0.36, cy - 24, -0.6], r: [Math.PI, 0, 0] });
  if (card.face === 'slash' || card.face === 'claw') for (let i = 0; i < 4; i++) B.add(cbox(1.6, 34, 0.8, 0.2), ac, { p: [L * 0.63 + i * 6, 34, -0.5], r: [0, 0, 0.5] });

  // ขอบบน (ด้านที่หันเข้าหากระจก) โลโก้ รุ่นชิป แถบไฟ ช่องไฟเลี้ยง
  const zt = T - 7 - Math.max(16, T * 0.6) / 2, topY = H + 0.35, up = [-Math.PI / 2, 0, 0];
  const lg = textTexture(cardLabel, { size: 90, spacing: 2 }), lh = Math.min(12, 92 / lg.userData.ratio);
  const edgeInk = lite ? '#50545c' : '#e2e5ea', logoMat = has('logo') || has('edge') || fe ? (fe ? label(cardLabel, '#d8dbe0').mat : ledMat(zone, 'strip', { map: lg, gain: 1.9 })) : label(cardLabel, edgeInk, { size: 90, spacing: 2 }).mat;
  B.add(plane(lh * lg.userData.ratio, lh), logoMat, { p: [16 + lh * lg.userData.ratio / 2, topY, fe ? T / 2 : zt], r: up, led: 'x' });
  const cn = label(chip.chip.toUpperCase(), edgeInk, { size: 70, weight: 600 });
  B.add(plane(8 * cn.ratio, 8), cn.mat, { p: [L - 18 - 4 * cn.ratio, topY, fe ? T / 2 : zt + 1], r: up });
  if (has('edge')) { B.add(cbox(L * 0.8, 1.4, 2.6, 0.5), led, { p: [L * 0.48, H - 0.2, T - 4.6], led: 'x' }); B.add(cbox(L * 0.3, 1.4, 1.6, 0.4), led, { p: [L * 0.2, H - 0.2, T - 7 - Math.max(16, T * 0.6) + 3], led: 'x' }); }
  if (card.lcd) { B.add(cbox(64, 2, 26, 0.8), pl, { p: [L * 0.52, H + 0.4, zt] }); B.add(plane(22, 22), screenMat(lcdTexture), { p: [L * 0.52, H + 1.5, zt], r: up }); }
  const px = fe ? L * 0.5 : L * 0.6;
  const pin12 = chip.vendor === 'NVIDIA' && /RTX [45]/.test(chip.chip) && chip.watt >= 200;
  B.add(cbox(pin12 ? 22 : 40, 9, 9, 0.6), plastic('#101113'), { p: [px, H - 6, 12] });
  const g = B.build('gpu'); for (const r of rotors) g.add(r);
  return { group: g, dims: D, rotors, anchors: { power: [px, H - 2, 12], pin12, ports: null } };
}

function bracket(B, T) {
  const slots = T > 62 ? 3 : 2, w = slots * 20.3 - 2, m = metal('#8d9198', 0.36), blk = dark();
  const s = rrect(w, 118, 2, w / 2, 59 - 8); for (let i = 0; i < 6; i++) for (let k = 1; k < slots; k++) s.holes.push(rrHole(11, 9, 1.5, 10 + k * 20.3, 10 + i * 16));
  B.add(extr(s, 1.4, 0.3, 5), m, { p: [-2.4, 0, 1], r: [0, -Math.PI / 2, 0] });
  B.add(cbox(13, 1.4, w, 0.3), m, { p: [-7, 110, w / 2 + 1] });
  for (let i = 0; i < 4; i++) { const h = i === 3 ? 15 : 17; B.add(cbox(5, h, 7, 0.6), metal('#c9ccd1', 0.3), { p: [-3, 14 + i * 25, 11] }); B.add(cbox(5.6, h - 2.4, 4.6, 0.4), blk, { p: [-3, 14 + i * 25, 11] }); }
}

function waterblock(B, card, chip, D, water, zone) {
  const { L, H, T } = D, cy = H / 2, led = ledMat(zone), m = metal(water.metal, 0.25), lite = isLight(card.body);
  B.add(extr(rrect(L - 2, H - 3, 5, L / 2, cy), 3, 0.8), paint(card.body, 0.42), { p: [0, 0, 0] });
  B.add(extr(rrect(L - 18, H - 14, 6, L / 2 + 4, cy + 3), 9, 1), m, { p: [0, 0, 9] });
  const ch = rrect(L * 0.62, H - 44, 10, L * 0.46, cy + 2);
  B.add(extr(ch, 3, 0.8), fluid(water.coolant), { p: [0, 0, 18] });
  for (let i = 0; i < 24; i++) B.add(unitBox, m, { p: [L * 0.36 + i * 2.6, cy + 2, 21.4], s: [0.9, H * 0.42, 1.4] });
  B.add(extr(rrect(L - 22, H - 18, 6, L / 2 + 4, cy + 3), 11, 1.6), acrylic('#dfe8f2', 0.2), { p: [0, 0, 18.2] });
  B.add(cbox(L - 40, 2, 3, 0.6), led, { p: [L / 2, H - 8, 20], led: 'x' }); B.add(cbox(L - 40, 2, 3, 0.6), led, { p: [L / 2, 12, 20], led: 'x' });
  for (let i = 0; i < 14; i++) B.add(disc(2.4, 1.6, 0.5, 10), chrome(), { p: [18 + (i % 7) * ((L - 32) / 6), i < 7 ? 14 : H - 6, 28.8] });
  const tx = L * 0.7; B.add(cbox(52, 22, 30, 2), m, { p: [tx, H - 4, 18] });
  for (const s of [-1, 1]) { B.add(disc(9, 8, 1, 24), m, { p: [tx + s * 13, H + 7, 18], r: [-Math.PI / 2, 0, 0] }); }
  const t = label(chip.chip, lite ? '#444850' : '#e6e9ee', { size: 80 }), w = Math.min(80, 14 * t.ratio); B.add(plane(w, w / t.ratio), t.mat, { p: [L * 0.24 + 10, H - 22, 29.6] });
  const up = [-Math.PI / 2, 0, 0], e = label(chip.name.toUpperCase(), '#dfe2e8', { size: 70 }); B.add(plane(9 * e.ratio, 9), e.mat, { p: [20 + 4.5 * e.ratio, H - 1, 12], r: up });
  void shade; void mesh; void ink;
  const px = L * 0.44; B.add(cbox(22, 9, 9, 0.6), plastic('#101113'), { p: [px, H - 6, 8] });
  return { group: B.build('gpu'), dims: D, rotors: [], anchors: { power: [px, H - 2, 8], pin12: true, ports: [[tx - 13, H + 15, 18], [tx + 13, H + 15, 18]] } };
}
