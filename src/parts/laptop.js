import * as THREE from 'three';
import { Builder, cbox, disc, extr, rrect, rrHole, poly, plane, tube, circHole, rng } from '../core/builder.js';
import { plastic, metal, dark, rubber, label, ink, isLight, shade, calm, copper, chrome, glow, mesh, gloss, carbon, alu } from '../core/materials.js';
import { ledMat } from '../core/led.js';
import { blob } from '../core/textures.js';
import { LAPTOPS, LAP_CPUS, LAP_GPUS, APPLE_CHIPS, LAP_LAYS, MAC_NAMES, lapKeys, lapKbH, byId } from '../data/index.js';
import { buildLapKeys } from './keyboard.js';
import { padTexture } from './screens.js';
import { UP, DOWN, shadow, sheet, surf, flatText, pcb, chip, mem, vrm, sodimm, m2, screw, blower, fins, port, appleShape } from './unit-kit.js';

const FOOT = 1.4, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/* รวมค่าของรุ่นกับที่ผู้ใช้แต่ง ใช้ทั้งโมเดลและเมนู */
export function lapSpec(s) {
  const q = s.lap, m = byId(LAPTOPS, q.id), body = m.colors[q.color]?.[1] || m.colors[0][1], lid = q.lid || body, deck = q.deck || body, base = q.base || body, chipset = m.apple ? byId(APPLE_CHIPS, q.cpu) : byId(LAP_CPUS, q.cpu), gpu = byId(LAP_GPUS, q.gpu);
  const key = q.key || (m.keys === 'body' ? body : m.keys) || (isLight(body) && !m.white ? '#d3d5d9' : '#17181b');
  return { q, m, body, lid, deck, base, key, leg: q.leg || (isLight(key) ? '#33363d' : '#d9dce2'), pad: q.pad || shade(deck, isLight(deck) ? (m.apple ? 0.9 : 0.93) : m.apple ? 1.35 : 0.82), chipset, gpu };
}
/* ขนาดที่ใช้ร่วมกันทุกชั้น */
export function lapDims(m) {
  const [W, D, T] = m.dims, thin = !!m.apple || m.metal, lt = m.apple ? 4.2 : thin ? 5.4 : 7.6, h = T - lt - FOOT, y1 = FOOT + h, hz = -D / 2 + m.shelf + (m.shelf ? 5 : 6.5), Ld = D / 2 - hz - 0.4, lay = LAP_LAYS[m.lay], P = Math.min(19.05, (W - (m.spk ? 34 : 24)) / lay.w), kh = lapKbH(m.lay) * P, k0 = -D / 2 + m.shelf + (m.apple ? 13 : m.shelf ? 20 : 17), left = D / 2 - k0 - kh, th = clamp(left - 14, 44, m.apple ? 98 : 86), tw = m.apple ? W * 0.45 : Math.min(150, th * 1.62);
  const asp = m.asp, d = m.size * 25.4, sh0 = d / Math.hypot(asp, 1), sw0 = sh0 * asp, f = Math.min(1, (W - 6) / sw0, (Ld - 11) / sh0), sw = sw0 * f, sh = sh0 * f, mt = clamp((W - sw) / 2, m.apple ? 4 : 5.5, Ld - sh - 5);
  return { W, D, T, thin, lt, h, y1, hz, Ld, P, kw: lay.w * P, kh, kz: k0 + kh / 2, tw, th, tz: k0 + kh + (left - th) / 2, tx: m.lay === 'num' ? -(lay.w - 15) * P / 2 : 0, sw, sh, sy: Ld - mt - sh / 2, r: m.apple ? 12 : m.shelf ? 7 : 9 };
}
/* ระยะที่แต่ละชั้นลอยขึ้นเมื่อแยก */
export const LAP_LAYERS = [['bottom', 'ฝาล่าง', 0], ['battery', 'แบตเตอรี่และลำโพง', 88], ['board', 'เมนบอร์ด', 196], ['cool', 'ระบายความร้อน', 306], ['deck', 'แป้นพิมพ์และทัชแพด', 430], ['lid', 'จอและฝาหลัง', 470]];

export function buildLaptop(s, smat) {
  const S = lapSpec(s), { q, m, gpu, chipset } = S, G = lapDims(m), { W, D, h, y1, hz, Ld, lt, r } = G, root = new THREE.Group(), own = [], layers = {}, rotors = [], mac = !!m.apple, tier = gpu.igp ? 0 : gpu.pt;
  const A = surf(S.base, q.finish, m.metal), Dk = surf(S.deck, q.finish, m.metal), Lm = surf(S.lid, q.finish, m.metal), trim = plastic(shade(calm(S.base, 0.7), 0.55), 0.6), bar = ledMat('lapbar', 'strip', { gain: 1.5 }), litBar = q.bar && m.bar;
  const layer = (id, group, y = 0) => { const L = LAP_LAYERS.find((x) => x[0] === id), g = new THREE.Group(); g.add(group); g.position.y = y; g.userData.home = [0, y, 0]; g.userData.ex = [0, L[2], 0]; layers[id] = g; root.add(g); return g; };
  // ความหนาภายในที่เหลือ บีบชิ้นส่วนให้พอดีเครื่องบาง
  const room = h - 1.8, squash = Math.min(1, (room - 2.4) / 9.4), yi = FOOT + 1.7;

  /* ---------- ฝาล่าง ---------- */
  {
    const B = new Builder(), wall = rrect(W, D, r); wall.holes.push(rrHole(W - 3.2, D - 3.2, r - 1.6, 0, 0)); B.add(extr(wall, h - 2, 0.7, 10), A, { p: [0, FOOT, 0], r: UP }); B.add(extr(rrect(W - 1, D - 1, r - 0.5), 1.5, 0.6, 10), A, { p: [0, FOOT - 0.1, 0], r: UP });
    for (const x of [-1, 1]) for (const z of [-1, 1]) if (mac) B.add(disc(8, FOOT, 0.4, 28), rubber(), { p: [x * (W / 2 - 26), 0, z * (D / 2 - 24)], r: UP }); if (!mac) for (const z of [-1, 1]) B.add(cbox(W * 0.72, FOOT, 7, 0.5), rubber(), { p: [0, FOOT / 2, z * (D / 2 - 18)] });
    // เสายึดน็อตและแผ่นฉนวนด้านใน
    B.add(sheet(rrect(W - 5, D - 5, r - 2), W, D), plastic('#1a1b1f', 0.8), { p: [0, FOOT + 1.45, 0], r: UP }); for (const x of [-1, -0.33, 0.33, 1]) for (const z of [-1, 1]) { B.add(disc(3, Math.max(1.5, room * 0.6), 0.3, 16), metal('#8f949d', 0.4), { p: [x * (W / 2 - 9), FOOT + 1.4, z * (D / 2 - 9)], r: UP }); }
    if (m.fans) for (const x of [-1, 1]) { B.add(plane(W * 0.27, D * 0.3), dark(), { p: [x * W * 0.3, FOOT + 1.5, -D * 0.2], r: UP }); for (let i = 0; i < 9; i++) B.add(cbox(W * 0.25, 0.5, 1.3, 0.1), plastic('#2b2d33', 0.7), { p: [x * W * 0.3, FOOT + 1.7, -D * 0.2 + (i - 4) * D * 0.03] }); }
    // ช่องต่อข้างเครื่อง
    const py = FOOT + (h - 2) * 0.52, mh = h - 3.4, side = (x, list, z0) => { let z = z0; for (const k of list) { const w = { a: 13.6, hdmi: 15, lan: 13, sd: 24.5, mag: 17, audio: 5 }[k] || 9; z += w / 2; port(B, k, [x * W / 2 + x * -0.08, py, z], x * Math.PI / 2, mh); z += w / 2 + 6; } }, zp = -D / 2 + m.shelf + 22;
    if (mac) { side(-1, m.id.includes('neo') ? ['c', 'c'] : ['mag', 'c', 'c', ...(m.fans ? ['audio'] : [])], zp); if (m.fans) side(1, ['sd', 'c', 'hdmi'], zp); else side(1, ['audio'], zp); }
    else if (m.shelf >= 20) { side(-1, ['lan', 'c', 'audio'], zp); side(1, ['a', 'a'], zp + 10); let x = -W * 0.2; for (const k of ['dc', 'hdmi', 'c', 'a']) { port(B, k, [x, py, -D / 2 + 0.08], Math.PI, mh); x += W * 0.13; } }
    else { side(-1, ['dc', 'hdmi', 'c', 'c', 'audio'], zp); side(1, ['sd', 'c', 'a'], zp + 6); }
    // ช่องลมออกหลังและข้าง
    if (m.fans) { const vh = Math.min(h - 4, 9); for (const x of m.shelf ? [-1, 1] : [0]) { const vw = m.shelf ? W * 0.2 : W * 0.56, X = x * W * 0.375; B.add(cbox(vw, vh, 0.6, 0.2), dark(), { p: [X, py, -D / 2 + 0.05] }); for (let i = 0; i < Math.floor(vw / 5.4); i++) B.add(cbox(1.1, vh, 0.8, 0.2), m.shelf ? copper() : trim, { p: [X - vw / 2 + 3 + i * 5.4, py, -D / 2 - 0.02] }); if (m.shelf) B.add(cbox(vw + 4, 1, 1.4, 0.3), m.bar === 'wrap' && q.bar ? bar : plastic(m.accent, 0.4), { p: [X, py + vh / 2 + 1.1, -D / 2 - 0.2], led: 0.5 }); } if (m.shelf) for (const x of [-1, 1]) for (let i = 0; i < 11; i++) B.add(cbox(0.8, vh, 1.6, 0.2), dark(), { p: [x * (W / 2 - 0.1), py, -D / 2 + 8 + i * 3.2] }); }
    if (mac) { const l = label('MacBook', shade(calm(S.base), 0.6), { size: 60 }); B.add(plane(5 * l.ratio, 5), l.mat, { p: [0, FOOT - 0.16, 0], r: DOWN }); }
    // แถบไฟขอบเครื่อง
    if (litBar) { const y = FOOT + 1.7; B.add(cbox(W - r * 2.6, 1.5, 1.6, 0.5), bar, { p: [0, y, D / 2 - 0.3], led: 'x' }); if (m.bar === 'wrap') for (const x of [-1, 1]) B.add(cbox(1.6, 1.5, D * 0.62, 0.5), bar, { p: [x * (W / 2 - 0.3), y, D * 0.12], led: 'z' }); B.add(plane(W * 1.45, D * 1.7), ledMat('lapbar', 'haze', { map: blob(1), gain: 0.2, clip: 'desk' }), { p: [0, 0.5, 0], r: UP, led: 0.5 }); }
    shadow(B, W, D, [0, 0.3, 0]); layer('bottom', B.build('bottom'));
  }

  /* ---------- ผังภายใน ---------- */
  const R = clamp((W - (tier ? 194 : 150)) / 4, 24, mac ? 40 : 46), zr = -D / 2 + 8, fz = zr + R + 13, zb = m.fans ? Math.min(zr + R * 2 + 14 + Math.max(36, D * 0.17), D / 2 - 62) : zr + D * 0.34, fx = W / 2 - R - 13, cw = m.fans ? 2 * (fx - R - 5) : W * 0.86, kc = Math.min(1, cw / 168);
  const inner = (id, B, extra) => { const g = B.build(id); if (extra) g.add(extra); g.scale.y = squash; return layer(id, g, yi); };
  {
    const B = new Builder(), z0 = zb + 3, bd = D / 2 - 8 - z0, spW = mac && m.fans ? 24 : 30, bw = W - 18 - spW * 2, n = mac ? 6 : bw > 260 ? 4 : 3, wh = m.size >= 15.6 ? (mac && !m.fans ? 66.5 : 99.9) : m.size >= 14 ? 73 : m.size > 13.2 ? 54 : 36.5;
    for (let i = 0; i < n; i++) { const w = bw / n - 2, x = -bw / 2 + bw / n * (i + 0.5), dz = mac && (i === 0 || i === n - 1) ? bd * 0.12 : 0; B.add(cbox(w, 6.4, bd - 2 - dz, 1.4), plastic('#1a1b1f', 0.62), { p: [x, 3.4, z0 + bd / 2 - dz / 2] }); B.add(cbox(w - 6, 0.2, 5, 0.05), plastic('#2f323a', 0.7), { p: [x, 6.7, z0 + 8] }); }
    B.add(cbox(bw, 3, 9, 0.6), plastic('#14151a', 0.5), { p: [0, 3.4, z0 + 2.5] }); flatText(B, `${wh} Wh`, '#d3d8e0', 11, [0, 6.72, z0 + bd * 0.5], { max: bw / n * 0.92 * (n % 2 ? 1 : 0.9) + (n % 2 ? 0 : bw / n * 0.6) }); flatText(B, 'LITHIUM ION POLYMER', '#7b8291', 4, [0, 6.72, z0 + bd * 0.5 + 12], { max: bw * 0.4 });
    for (const x of [-1, 1]) { const X = x * (W / 2 - 8 - spW / 2); B.add(cbox(spW - 2, 6, bd - 6, 2), plastic('#101114', 0.5), { p: [X, 3.2, z0 + bd / 2] }); B.add(cbox(spW - 9, 0.4, bd * 0.4, 0.1), metal('#5b606b', 0.4), { p: [X, 6.4, z0 + bd * 0.6] }); for (let i = 0; i < 2; i++) B.add(disc(3.4, 0.5, 0.2, 20), copper(), { p: [X, 6.2, z0 + bd * 0.2 + i * 9], r: UP }); for (const z of [z0 + 5, z0 + bd - 6]) screw(B, [X + x * 8, 6.1, z]); }
    B.add(cbox(20, 0.3, 12, 0.1), plastic('#b8791c', 0.45), { p: [bw * 0.2, 6.2, z0 - 3] }); inner('battery', B);
  }

  /* ---------- เมนบอร์ด ---------- */
  const cz = m.fans ? fz : (zr + zb) / 2, two = tier > 0, cx = two ? -cw * 0.27 : 0, gx = two ? cw * 0.2 : 0;
  {
    const B = new Builder(), col = mac ? '#101114' : { Dell: '#122a42', LG: '#123a2a', Microsoft: '#141d2c', Samsung: '#12304a', Framework: '#15181d' }[m.brand] || '#14161a', hw = W / 2 - 10, Y = 1.2;
    let shape, bw = W - 20, bd = zb - zr; const mid = (zr + zb) / 2;
    if (m.fans) { const c = cw / 2, zs = fz + R + 4; shape = poly([[-c, -zr], [c, -zr], [c, -zs], [hw, -zs], [hw, -zb], [-hw, -zb], [-hw, -zs], [-c, -zs]].map(([x, y]) => [x, y + mid])); } else { bw = W * 0.8; shape = rrect(bw, bd - 8, 5); }
    pcb(B, shape, bw, bd, col, [0, 0, mid]);
    if (mac) {
      const mx = chipset.gpu, w = (mx >= 32 ? 34 : mx >= 20 ? 28 : mx >= 10 ? 23 : 18) * Math.min(1, kc * 1.3), gb = q.ram, n = mx >= 32 ? 4 : 2; chip(B, [0, Y, cz], [w * 1.95, w * 1.28], [w, w], chipset.name.replace(/ \(.*/, ''), { sub: '#1b1d22', sec: `${chipset.cores} CPU · ${mx} GPU` });
      for (let i = 0; i < n; i++) mem(B, [(i % 2 ? 1 : -1) * w * 0.74, Y + 1, cz + (n === 4 ? (i < 2 ? -1 : 1) * w * 0.27 : 0)], [w * 0.4, n === 4 ? w * 0.5 : w * 0.72], `${gb / n}GB`);
      for (const x of [-1, 1]) for (let i = 0; i < 2; i++) mem(B, [x * (cw * 0.36 + 5), Y, cz - 11 + i * 20], [13, 17], i ? '' : 'NAND'); vrm(B, [0, Y, cz - w * 0.64 - 10], Math.min(10, Math.floor(cw * 0.7 / 9)), 9); if (m.fans) { for (const x of [-1, 1]) { vrm(B, [x * W * 0.3, Y, zb - 12], 5, 9.4); mem(B, [x * W * 0.16, Y, zb - 14], [11, 11]); } flatText(B, q.ssd, '#79808e', 5, [0, Y + 0.1, zb - 10]); }
    } else {
      const k = kc; chip(B, [cx, Y, cz], [45 * k, 37.5 * k], [27 * k, 15 * k], chipset.name.replace(/^(Core Ultra|Ryzen AI|Ryzen|Core|Snapdragon) /, ''), { sec: chipset.brand });
      if (two) { const d = clamp(12 + tier * 0.15, 17, 28) * k, n = Math.min(8, Math.round(parseInt(gpu.vram, 10) / 2)), g = 44 * k; chip(B, [gx, Y, cz], [g, g], [d, d * 0.92], gpu.name.replace(/RTX | Laptop/g, ''), { sec: 'RTX' }); const at = [[1, -0.5], [1, 0.5], [-0.5, 1], [0.5, 1], [-0.5, -1], [0.5, -1], [-1, 0.5], [-1, -0.5]].slice(0, n); for (const [a, b] of at) { const X = Math.abs(a) === 1; if (a === -1 && gx - g / 2 - 15 * k < cx + 23 * k) continue; mem(B, [gx + a * (X ? g / 2 + 7.5 * k : 15 * k), Y, cz + b * (X ? 15 * k : g / 2 + 7.5 * k)], X ? [12 * k, 13.4 * k] : [13.4 * k, 12 * k], n > 6 && parseInt(gpu.vram, 10) > 20 ? '3GB' : '2GB'); } vrm(B, [gx, Y, cz - g / 2 - 21 * k], 6, 8.6 * k); }
      vrm(B, [cx, Y, cz - 27 * k], 5, 8.6 * k);
      const zl = zb - 19;
      if (m.slots) { const n = Math.min(m.slots, 2); for (let i = 0; i < n; i++) sodimm(B, [(i - 0.5) * 72, Y, zl - 1], `${q.ram / n}GB ${m.cpus.some((c) => c.includes('i5') || c.includes('i7')) ? 'DDR5-5600' : 'DDR5-6400'}`); }
      else for (let i = 0; i < 4; i++) mem(B, [(i - 1.5) * 19, Y, zb - 14], [15, 12], `${q.ram / 4}GB`);
      m2(B, [Math.min(W / 2 - 56, Math.max(119, W / 2 - 60)), Y, zl], 74, q.ssd, 'PCIe NVMe'); if (W > 350) m2(B, [-(W / 2 - 84), Y, zl], 42, 'M.2', 'ว่างเพิ่มได้'); B.add(cbox(22, 1.1, 24, 0.2), plastic('#1c2a3a', 0.5), { p: [-(W / 2 - 28), Y + 2, zl] }); B.add(cbox(18, 1.2, 15, 0.2), metal('#a7acb5', 0.35), { p: [-(W / 2 - 28), Y + 3, zl - 2] }); flatText(B, 'Wi-Fi 7', '#2a2d33', 3.6, [-(W / 2 - 28), Y + 3.68, zl - 2]);
      for (const x of [-1, 1]) B.add(tube([[x * 3 - (W / 2 - 28), Y + 3, zl - 10], [x * 5 - (W / 2 - 24), Y + 4, zl - 18], [-(W / 2 - 14), Y + 3, fz + R - 6]], 0.6, 16, 6), x > 0 ? plastic('#e6e8ec') : dark());
    }
    // ตัวเก็บประจุจิ๋วและน็อตยึดบอร์ด
    const rd = rng(W | 0); for (let i = 0; i < 120; i++) { const x = (rd() - 0.5) * (m.fans ? cw - 10 : bw - 16), z = zr + 8 + rd() * (bd - 18); B.add(cbox(1.4, 0.6, 0.8, 0.05), metal(rd() < 0.5 ? '#a58a58' : '#50555f', 0.45), { p: [x, Y + 0.3, z], r: [0, rd() < 0.5 ? 0 : Math.PI / 2, 0] }); } for (const x of [-1, 1]) for (const z of [zb - 5, m.fans ? zb - 32 : zr + 9]) screw(B, [x * (m.fans ? hw - 5 : bw / 2 - 8), Y, z], 2.2);
    inner('board', B);
  }

  /* ---------- ชุดระบายความร้อน ---------- */
  {
    const B = new Builder(), gr = new THREE.Group(), Y = 0.4, pl = (x, w, d) => { B.add(cbox(w, 1.8, d, 0.4), copper(), { p: [x, Y + 1, cz] }); B.add(cbox(w * 0.72, 1, d * 0.6, 0.3), metal('#b9bdc5', 0.35), { p: [x, Y + 2.2, cz] }); for (const a of [-1, 1]) for (const b of [-1, 1]) screw(B, [x + a * w * 0.44, Y + 1.9, cz + b * d * 0.42], 2); };
    if (m.fans) {
      const H = 7.4, hub = m.accent && !mac ? shade(m.accent, 0.6) : '#1b1d22'; for (const x of [-1, 1]) { rotors.push(blower(B, gr, [x * fx, 0, fz], R, H, { hub, text: mac ? '' : m.brand.toUpperCase() })); fins(B, [x * fx, 0.6, zr + 5.5], R * 1.9, H - 0.6, 9); if (m.shelf) fins(B, [x * (W / 2 - 9), 0.6, fz - 4], 7, H - 0.6, R * 1.1); }
      if (m.fans > 2) { const r3 = Math.min(20, cw * 0.13); rotors.push(blower(B, gr, [cw / 2 - r3 - 1, 1.4, zb - r3 - 3], r3, H - 1.6, { hub, blades: 27 })); }
      const chamber = tier >= 85 && !m.shelf; if (chamber) { B.add(extr(rrect(cw * 0.98, R * 1.85, 6), 1.7, 0.4, 8), metal('#33363d', 0.35), { p: [0, Y, cz], r: UP }); flatText(B, 'VAPOR CHAMBER', '#8b93a2', 5, [0, Y + 1.76, cz + R * 0.6]); for (const x of [cx, gx]) B.add(cbox(34 * kc, 0.8, 30 * kc, 0.3), copper(), { p: [x, Y + 2, cz] }); }
      else { pl(cx, 46 * kc, 40 * kc); if (two) pl(gx, 52 * kc, 50 * kc); }
      // ท่อความร้อนวิ่งจากชิปไปครีบทั้งสองข้าง
      const n = mac ? 1 : chamber ? 2 : m.shelf ? 5 : 3; for (let i = 0; i < n; i++) for (const x of [-1, 1]) { const o = (i - (n - 1) / 2) * 7, x0 = x * 6, zz = cz + o * 0.8, xe = x * (fx + R * 0.86); B.add(tube([[x0 - x * 14, Y + 3.6, zz], [x * cw * 0.3, Y + 3.6, zz - 1], [x * (cw / 2 - 2), Y + 5, zr + 14 + i * 2.4], [x * (fx - R * 0.5), H - 0.6, zr + 5.5 + o * 0.3], [xe, H - 0.6, zr + 5.5 + o * 0.3]], mac ? 3.2 : 2.7, 44, 8), i % 2 && !mac ? metal('#30333a', 0.35) : copper()); }
    } else { B.add(extr(rrect(W * 0.74, zb - zr - 14, 6), 0.9, 0.2, 8), alu('#8f949d', 0.35), { p: [0, Y, cz], r: UP }); B.add(extr(rrect(W * 0.5, (zb - zr) * 0.5, 4), 0.5, 0.1, 8), plastic('#26282d', 0.35), { p: [0, Y + 0.9, cz], r: UP }); flatText(B, 'ไม่มีพัดลม ระบายผ่านแผ่นกราไฟต์', '#aab1be', 6.4, [0, Y + 1.46, cz], { max: W * 0.44 }); }
    inner('cool', B, gr);
  }

  /* ---------- แป้นพิมพ์และทัชแพด ---------- */
  const sp = { k: {}, L: { w: LAP_LAYS[m.lay].w, h: lapKbH(m.lay) }, keys: lapKeys(m.lay), P: G.P, profile: 'lap', low: true, travel: 1, led: true, shine: isLight(S.key) ? 'none' : 'legend', paint: {}, legend: q.legend, names: mac ? MAC_NAMES : null, c: { base: S.key, mod: S.key, acc: S.key, leg: S.leg, legm: S.leg, lega: S.leg }, well: mac ? '#0c0d0f' : isLight(S.key) ? shade(S.deck, 0.7) : '#0e0f12' };
  const kb = buildLapKeys(sp); own.push(...kb.own); let keysAt;
  {
    const B = new Builder(), wrap = new THREE.Group(), t = 1.9, plate = rrect(W, D, r), kx = 0, kz = G.kz, mw = 1.8; plate.holes.push(rrHole(G.kw + mw, G.kh + mw, 2.6, kx, -kz)); plate.holes.push(rrHole(G.tw, G.th, mac ? 5 : 3, G.tx, -G.tz)); B.add(extr(plate, t, 0.6, 10), Dk, { p: [0, y1 - t, 0], r: UP });
    B.add(cbox(G.kw + 4, 0.6, G.kh + 4, 0.2), dark(), { p: [kx, y1 - 2.8, kz] }); B.add(extr(rrect(G.tw - 0.7, G.th - 0.7, mac ? 4.7 : 2.7), 1.2, 0.25, 8), mac || m.metal ? alu(S.pad, 0.34) : plastic(calm(S.pad, 0.72), 0.36), { p: [G.tx, y1 - 1.45, G.tz], r: UP }); B.add(plane(G.tw + 1, G.th + 1), dark(), { p: [G.tx, y1 - 1.7, G.tz], r: UP });
    kb.group.position.set(kx, y1 - 2.42, kz); keysAt = [kx, y1 - 2.42, kz]; wrap.add(kb.group);
    if (m.spk) for (const x of [-1, 1]) B.add(plane(Math.max(6, (W - G.kw) / 2 - 11), G.kh - 4), mesh(shade(S.deck, isLight(S.deck) ? 0.32 : 0.25), 1.9, 'round'), { p: [x * (G.kw / 2 + (W - G.kw) / 4 + 0.6), y1 + 0.06, kz], r: UP });
    else if (!mac) { const zs = -D / 2 + m.shelf + 9; B.add(plane(W * 0.5, 7), mesh(shade(S.deck, isLight(S.deck) ? 0.32 : 0.25), 2.4, 'hex'), { p: [0, y1 + 0.06, zs], r: UP }); B.add(disc(6, 0.5, 0.2, 28), metal(shade(S.accent || '#9aa0ab', 1), 0.3), { p: [W / 2 - 30, y1, zs], r: UP }); B.add(cbox(5, 0.3, 0.9, 0.1), q.bar ? ledMat('laptop') : dark(), { p: [W / 2 - 30, y1 + 0.55, zs], led: 0.5 }); }
    if (m.nub) { B.add(disc(3.4, 2.6, 1, 18), plastic('#c0202c', 0.7), { p: [G.P * (6.25) - G.kw / 2, y1 - 1.4, kz + 0.33 * G.P], r: UP }); for (let i = 0; i < 3; i++) B.add(cbox(26, 0.5, 8, 0.3), plastic('#26272b', 0.5), { p: [G.tx + (i - 1) * 27, y1 + 0.12, G.tz - G.th / 2 + 5] }); }
    // ท้ายเครื่องที่ยื่นเลยบานพับ
    if (m.shelf) { const d0 = m.shelf - 3, zc = -D / 2 + d0 / 2 + 0.4; B.add(extr(poly([[-d0 / 2, 0], [d0 / 2, 0], [d0 / 2 - 2, lt * 0.62], [-d0 / 2 + 5, lt * 0.62]]), W * 0.86, 0.8), Dk, { p: [W * 0.43, y1 - 0.4, zc], r: [0, -Math.PI / 2, 0] }); for (let i = 0; i < 22; i++) if (Math.abs(i - 10.5) > 4) B.add(cbox(6.5, 0.5, 2, 0.2), dark(), { p: [(i - 10.5) * 13.2, y1 + lt * 0.62 - 0.35, zc], r: [0, 0.5, 0] }); const l = label(m.brand.toUpperCase(), ink(S.deck), { size: 64 }), w = Math.min(60, 6 * l.ratio); B.add(plane(w, w / l.ratio), l.mat, { p: [0, y1 + lt * 0.62 - 0.32, zc], r: UP }); }
    if (!mac && !m.white) { const st = (x, a, b, c) => { B.add(cbox(17, 0.14, 13, 0.05), plastic(c, 0.35), { p: [x, y1 + 0.05, D / 2 - 14] }); flatText(B, a, '#f0f2f5', 3.1, [x, y1 + 0.15, D / 2 - 16.6], { max: 14.4 }); flatText(B, b, '#cfd5df', 2.4, [x, y1 + 0.15, D / 2 - 12], { max: 14.4 }); }; st(-W / 2 + 19, chipset.brand.toUpperCase(), chipset.name.split(' ').slice(0, 3).join(' '), chipset.brand === 'AMD' ? '#2a2c31' : '#174a8c'); if (two) st(-W / 2 + 40, 'GEFORCE', gpu.name.replace(' Laptop', ''), '#2f5d16'); }
    // ร่องเปิดฝา
    B.add(cbox(mac ? 52 : 62, 0.8, 2, 0.3), plastic(shade(calm(S.deck), 0.7), 0.5), { p: [0, y1 - 0.42, D / 2 - 0.6] });
    for (const x of mac ? [0] : [-1, 1]) B.at([x * W * 0.33, y1 + 0.9, hz - 0.4], [0, Math.PI / 2, 0], (b) => { const l = mac ? W * 0.74 : 46; b.add(disc(mac ? 2.7 : 3.6, l, 0.5, 20), mac ? plastic('#15161a', 0.5) : plastic(shade(calm(S.deck), 0.6), 0.5), { p: [0, 0, -l / 2] }); });
    wrap.add(B.build('deck')); layer('deck', wrap);
  }

  /* ---------- จอและฝาหลัง ---------- */
  const pivot = new THREE.Group(), parts = {}; pivot.position.set(0, y1 + 0.5, hz); pivot.userData.home = [0, y1 + 0.5, hz]; pivot.userData.ex = [0, LAP_LAYERS[5][2], 0]; layers.lid = pivot; root.add(pivot);
  const sub = (id, g, z) => { g.userData.home = [0, 0, 0]; g.userData.ex = [0, 0, z]; parts[id] = g; pivot.add(g); };
  {
    const B = new Builder(), y = Ld / 2, z = -lt - 0.02, back = [0, Math.PI, 0], sh = rrect(W, Ld, r); B.add(extr(sh, lt - 1.1, m.shelf ? 1.4 : 0.9, 10), m.lid === 'forged' && !q.finish && !q.lid ? carbon() : Lm, { p: [0, y, -lt] });
    if (q.skin !== 'none') { const map = padTexture(q.skin === 'stripe' ? 'stripe' : q.skin, S.lid, q.skinHex, W, Ld, '', rng), mt = new THREE.MeshStandardMaterial({ map, color: new THREE.Color().setScalar(isLight(S.lid) ? 0.62 : 0.85), roughness: q.finish === 'gloss' ? 0.2 : 0.5, metalness: 0.1 }); own.push(map, mt); B.add(sheet(rrect(W - 3, Ld - 3, r - 1.5), W, Ld), mt, { p: [0, y, z], r: back }); }
    const lz = z - 0.04, led = ledMat('laptop', 'strip', { gain: 1.4 }), on = q.logo, ik = ink(S.lid);
    if (mac) { const mt = m.lit && on ? glow('#ffffff', 1.25) : metal(isLight(S.lid) ? '#8d9199' : '#c3c7ce', 0.18); if (on) for (const q2 of appleShape(38)) B.add(extr(q2, 0.12, 0.02, 14), mt, { p: [0, y + 2, lz + 0.02], r: back }); }
    else if (on) {
      const txt = (t, h2, x, yy, lit, o = {}) => { const l = label(t, lit ? '#fff' : ik, { size: 90, ...o }); B.add(plane(h2 * l.ratio, h2), lit ? ledMat('laptop', 'strip', { map: l.map, gain: 1.7 }) : l.mat, { p: [x, yy, lz], r: back, led: 'uv' }); return h2 * l.ratio; };
      if (m.lid === 'slash') { const a = 0.62, l = Math.hypot(W, Ld) * 0.62; B.add(cbox(1, l, 0.16, 0.06), plastic(isLight(S.lid) ? '#8f949d' : '#50545d', 0.3), { p: [0, y, lz], r: [0, 0, a] }); const step = 5.2; for (let i = 0; i < 24; i++) for (let j = 0; j < 14; j++) { const X = -W / 2 + 22 + i * step * 1.7 + (j % 2) * step * 0.85, Yy = 20 + j * step * 1.05; if (X < (y - Yy) * Math.tan(a) * 1 - 10 && X > -W / 2 + 14) B.add(plane(2.3, 2.3), i % 1 === 0 ? led : led, { p: [-X, Yy + 4, lz - 0.02], r: [0, Math.PI, Math.PI / 4], led: i / 24 }); } txt('ROG', 17, -W * 0.27, Ld * 0.74, m.lit); }
      else if (m.lid === 'line') { B.add(cbox(1.5, Math.hypot(W, Ld) * 0.7, 0.16, 0.06), m.lit ? led : metal('#8f949d', 0.25), { p: [0, y, lz], r: [0, 0, 0.72], led: 'y' }); txt(m.brand === 'ASUS' && m.lit ? 'ROG' : m.brand.toUpperCase(), 9, -W * 0.34, Ld * 0.16, false); }
      else if (m.lid === 'gear') { for (let i = 0; i < 6; i++) B.add(cbox(9, 9, 0.16, 0.06), metal('#7d828c', 0.2), { p: [Math.cos(i * Math.PI / 3) * 14, y + Math.sin(i * Math.PI / 3) * 14, lz], r: [0, 0, i * Math.PI / 3] }); B.add(new THREE.TorusGeometry(12, 2.6, 6, 40), metal('#7d828c', 0.2), { p: [0, y, lz + 0.9], s: [1, 1, 0.35] }); }
      else { const big = { Razer: 'RAZER', Alienware: 'ALIENWARE', Lenovo: m.name.startsWith('ThinkPad') ? 'ThinkPad' : m.name.startsWith('Legion') ? 'LEGION' : 'Lenovo', Acer: m.name.startsWith('Predator') ? 'PREDATOR' : 'acer', HP: m.name.includes('OMEN') ? 'OMEN' : m.name.startsWith('Victus') ? 'VICTUS' : 'hp', GIGABYTE: m.name.startsWith('AORUS') ? 'AORUS' : 'GIGABYTE' }[m.brand] || m.brand; const corner = m.name.startsWith('ThinkPad') || m.name.startsWith('Legion'); txt(big, m.lit ? 15 : 12, corner ? -W * 0.32 : 0, corner ? Ld * 0.88 : y + 4, m.lit); if (m.kind === 'เกมมิ่ง') { for (const x of [-1, 1]) B.add(cbox(1.2, Ld * 0.72, 0.16, 0.06), plastic(shade(calm(S.lid), isLight(S.lid) ? 0.8 : 1.8), 0.3), { p: [x * W * 0.31, y, lz], r: [0, 0, x * -0.16] }); B.add(cbox(W * 0.3, 1.6, 0.16, 0.06), plastic(shade(m.accent, 0.7), 0.3), { p: [0, Ld * 0.2, lz] }); } }
    }
    sub('back', B.build('lidback'), -118);
    // ชั้นจอด้านใน: แผ่นไฟ แผงวงจรจอ และสาย
    const C = new Builder(), oled = /OLED/.test(m.panel), cy = G.sy; C.add(cbox(G.sw + 1, G.sh + 1, 0.9, 0.2), metal('#8f949d', 0.4), { p: [0, cy, -1.75] }); C.add(plane(G.sw - 2, G.sh - 2), oled ? plastic('#17191f', 0.25) : glow('#dfe8f5', 0.62), { p: [0, cy, -1.28] }); if (!oled) for (let i = 1; i < 12; i++) C.add(cbox(0.5, G.sh - 4, 0.1, 0.02), plastic('#b9c2d0'), { p: [-G.sw / 2 + G.sw * i / 12, cy, -1.24] }); if (cy - G.sh / 2 > 9) { C.add(cbox(G.sw * 0.7, 6, 1, 0.2), plastic('#14361f', 0.45), { p: [0, cy - G.sh / 2 - 4.4, -1.6] }); for (let i = 0; i < 9; i++) C.add(cbox(8, 3, 0.8, 0.1), plastic('#0f1013'), { p: [(i - 4) * G.sw * 0.07, cy - G.sh / 2 - 4.4, -0.9] }); } sub('panel', C.build('panel'), -58);
    // กรอบกับกระจกหน้า
    const E = new Builder(), bz = plastic('#0a0b0d', m.apple || /OLED/.test(m.panel) ? 0.16 : 0.5); E.add(extr(rrect(W - 0.8, Ld - 0.8, r - 0.4), 1.05, 0.3, 10), bz, { p: [0, y, -1.1] }); E.add(plane(G.sw, G.sh), smat, { p: [0, cy, 0.05] });
    const top = cy + G.sh / 2; if (m.cam === 'notch') E.add(extr(poly([[-19, 1], [-19, -5], [-17, -7], [17, -7], [19, -5], [19, 1]]), 0.06, 0.01), bz, { p: [0, top, 0.05] }); if (m.cam === 'island') E.add(extr(rrect(26, 6.2, 3.1), 0.06, 0.01, 10), dark(), { p: [0, top - 6.4, 0.06] }); E.add(disc(1.1, 0.05, 0.01, 16), gloss('#16233f'), { p: [m.cam === 'island' ? 8 : 0, m.cam === 'island' ? top - 6.4 : m.cam === 'notch' ? top - 3.4 : (top + Ld) / 2, 0.13] });
    if (!mac && cy - G.sh / 2 > 9) { const l = label(m.name.split(/ \(| \d/)[0].toUpperCase(), '#8b919d', { size: 60 }), w = Math.min(4 * l.ratio, 70); E.add(plane(w, w / l.ratio), l.mat, { p: [0, (cy - G.sh / 2) / 2 + 1, 0.04] }); } else if (mac && cy - G.sh / 2 > 11) { const l = label('MacBook', '#8b919d', { size: 60 }); E.add(plane(4 * l.ratio, 4), l.mat, { p: [0, 6, 0.04] }); }
    sub('glass', E.build('glass'), 0);
  }

  const bot = (id) => LAP_LAYERS.find((x) => x[0] === id)[1], yt = (id) => yi + 8 * squash, mem2 = `${q.ram} GB`;
  const tags = [
    { layer: 'lid', name: bot('lid'), sub: `${m.size}" ${m.res} ${m.hz}Hz`, p: [W / 2, y1 + Ld * 0.6, hz - 20], lid: true }, { layer: 'deck', name: bot('deck'), sub: mac ? 'Magic Keyboard' : 'ไฟใต้แป้น', p: [W / 2, y1, D * 0.2] }, { layer: 'cool', name: bot('cool'), sub: m.fans ? `${m.fans} พัดลม${tier >= 85 && !m.shelf ? ' ห้องไอระเหย' : ' ท่อความร้อน'}` : 'ไม่มีพัดลม', p: [W / 2 - 14, yt('cool'), fz] },
    { layer: 'board', name: bot('board'), sub: `${chipset.name.replace(/ \(.*/, '')}${two ? ` · ${gpu.name.replace(' Laptop', '')}` : ''} · ${mem2}`, p: [W / 2 - 14, yt('board'), zb - 10] }, { layer: 'battery', name: bot('battery'), sub: 'ลิเทียมโพลิเมอร์', p: [W / 2 - 14, yt('battery'), D * 0.3] }, { layer: 'bottom', name: bot('bottom'), sub: 'ช่องลมและยางรอง', p: [W / 2, FOOT + h / 2, D * 0.2] },
  ];
  return { group: root, own, layers, parts, rotors, rig: kb.rig, keysAt, keySize: [G.kw, G.kh], smat, G, m, tags, open: (deg) => { pivot.rotation.x = (90 - deg) * Math.PI / 180; }, chips: { cx, gx, cz, zb, yi } };
}

/* ขาตั้งและแท่นพัดลมใต้โน้ตบุ๊ก สูง h */
export function buildStand(kind, W, D, h) {
  const B = new Builder(), m = alu('#c3c6cc');
  if (kind === 'riser') { B.add(cbox(W * 0.62, 4, 62, 1.4), m, { p: [0, 2, -20] }); for (const x of [-1, 1]) { B.add(cbox(26, 5, D * 0.78, 1.6), m, { p: [x * W * 0.27, h - 2.6, 0] }); B.add(extr(poly([[-26, 0], [26, 0], [13, h - 6], [-13, h - 6]]), 7, 1.4), m, { p: [x * W * 0.27 + 3.5, 3, -20], r: [0, -Math.PI / 2, 0] }); B.add(cbox(24, 0.8, D * 0.7, 0.3), rubber(), { p: [x * W * 0.27, h - 0.4, 0] }); } B.add(cbox(W * 0.5, 5, 24, 1.6), m, { p: [0, h - 3, -20] }); shadow(B, W * 0.7, 80, [0, 0.3, -20]); }
  if (kind === 'cool') {
    const pl = plastic('#17181c', 0.5), led = ledMat('lapbar', 'strip', { gain: 1.4 }), s = rrect(W + 22, D + 16, 14), R = Math.min(62, D * 0.22), at = [-W * 0.24, W * 0.24]; for (const x of at) s.holes.push(circHole(R, x, 0)); B.add(extr(s, h - 5, 2, 12), pl, { p: [0, 4, 0], r: UP });
    for (const x of at) { B.add(new THREE.TorusGeometry(R - 1, 1.8, 8, 60), led, { p: [x, h - 3, 0], r: UP, led: 'uv' }); for (let i = 0; i < 9; i++) B.add(cbox(R * 0.86, 1, 17, 0.3), plastic('#2a2d34', 0.5), { p: [x + Math.cos(i * 0.698) * R * 0.5, h * 0.5, Math.sin(i * 0.698) * R * 0.5], r: [0.5, -i * 0.698, 0, 'YXZ'] }); B.add(disc(R * 0.26, h * 0.5, 1, 28), pl, { p: [x, h * 0.3, 0], r: UP }); }
    B.add(cbox(W + 2, 2, 1.6, 0.5), led, { p: [0, h * 0.55, D / 2 + 8.2], led: 'x' }); for (const x of [-1, 1]) B.add(cbox(40, 9, 5, 1.6), pl, { p: [x * W * 0.24, h + 3, D / 2 + 4] }); for (const x of [-1, 1]) for (const z of [-1, 1]) B.add(disc(9, 4.4, 1, 22), rubber(), { p: [x * W * 0.42, 0, z * D * 0.4], r: UP }); B.add(plane(W * 1.4, D * 1.7), ledMat('lapbar', 'haze', { map: blob(1), gain: 0.16, clip: 'desk' }), { p: [0, 0.6, 0], r: UP, led: 0.5 }); shadow(B, W + 20, D + 14, [0, 0.3, 0]);
  }
  return B.build('stand');
}
