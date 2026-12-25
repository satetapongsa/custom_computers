import { kbSpec, kbSize } from './kb-layout.js';
import { MONITORS, DESKS, PADS, PAD_SIZES, CASES, DESK_H, footprint, screenSize, byId, LAPTOPS, MACS } from '../data/index.js';
/* ตำแหน่งชุดโต๊ะคอม (มิลลิเมตร) ตัวเครื่องอยู่จุดกำเนิดเสมอ โต๊ะเลื่อนเข้าหาเครื่อง */
const EDGE = 40, GAP = 34, TILT = 0.2;
export const monWidth = (m, n) => (n === 2 ? Math.round(2 * footprint(m) * Math.cos(TILT)) + 10 : footprint(m));
/* ความกว้างโต๊ะน้อยสุดที่วางของได้ครบ */
export const deskNeed = (m, n, spot, c, kw = 0) => Math.max(monWidth(m, n) + 40, kw) + (spot === 'floor' ? 0 : c.dims[0] + EDGE + GAP);

const MOUSE = 120, BESIDE = 230;
/* ความกว้างที่คีย์บอร์ดกับเมาส์ต้องใช้ */
export const kbNeed = (s) => (s.kb.on ? kbSize(kbSpec(s)).w + (PAD_SIZES[s.setup.padSize][0] >= 700 ? MOUSE + 60 : BESIDE + 44) : 0);

/* ความกว้างโต๊ะที่โหมดโน้ตบุ๊กและ Mac ต้องใช้ */
export function benchNeed(s) {
  if (s.mode === 'lap') return Math.max(kbNeed(s), byId(LAPTOPS, s.lap.id).dims[0] + (s.kb.on ? 60 : 2 * (BESIDE + 40)));
  const m = byId(MACS, s.mac.id); return Math.max(kbNeed(s), m.id === 'imac-24' ? m.dims[0] + 80 : footprint(byId(MONITORS, s.mac.display)) + 2 * (m.dims[0] + 70));
}
const STAND = { none: 0, riser: 96, cool: 34 };
/* โหมดโน้ตบุ๊กและ Mac: ตัวเครื่องอยู่จุดกำเนิด คีย์บอร์ดกับเมาส์อยู่ด้านหน้า */
function computeBench(s) {
  const u = s.setup, k = byId(DESKS, u.desk), p = byId(PADS, u.pad), w = u.deskW, d = k.depth, lap = s.mode === 'lap', m = byId(lap ? LAPTOPS : MACS, lap ? s.lap.id : s.mac.id), K = s.kb.on ? kbSize(kbSpec(s)) : null, imac = m.id === 'imac-24', ps = PAD_SIZES[u.padSize], wide = ps[0] >= 700;
  const [uw, ud, uh] = lap ? [m.dims[0], m.dims[1], m.dims[2]] : [m.dims[0], m.dims[2], m.dims[1]], front = 48;
  // ระยะจากขอบหลังโต๊ะถึงกลางเครื่อง
  const back = lap ? (K ? Math.max(ud / 2 + 14, Math.min(ud / 2 + 96, d - front - (s.kb.rest === 'none' ? 0 : 82) - K.d - 22 - ud / 2)) : Math.max(ud / 2 + 40, d - 78 - ud / 2)) : Math.min(imac ? 150 : 190, d * 0.27) + (imac ? 0 : 10);
  const cz = d / 2 - back, z0 = cz - d / 2, edge = cz + d / 2, side = !lap && s.mac.spot === 'left' ? -1 : 1, mo = !lap && !imac ? byId(MONITORS, s.mac.display) : null, [sw, sh] = mo ? screenSize(mo) : [0, 0], fw = mo ? footprint(mo) : uw, fx = mo ? -side * (fw / 2 + uw / 2 + 42) : 0, my = mo ? 118 + sh / 2 : 0, mons = mo ? [{ p: [fx, my, z0 + Math.min(185, d * 0.27)], ry: 0 }] : [];
  const unitF = lap ? ud / 2 : mo ? mons[0].p[2] + 116 : ud / 2 + 20, rest = !K || s.kb.rest === 'none' ? 0 : 82, onPad = lap && !K && wide && s.lap.stand === 'none';
  let pd = Math.min(ps[1], onPad ? d - 60 : Math.max(150, edge - 22 - unitF - 10)), pw = Math.min(ps[0], w - 40), px = fx, mx, kb = null, pz = edge - pd / 2 - 22;
  if (K) {
    if (!wide) pw = Math.max(BESIDE, Math.min(ps[0], w - 40 - K.w)); const tot = wide ? K.w + MOUSE : K.w + 16 + pw, x0 = fx - tot / 2; if (wide) pw = Math.min(Math.max(pw, tot + 30), w - 20);
    kb = { p: [x0 + K.w / 2, wide ? 4.1 : 0, edge - 48 - rest - K.d / 2], w: K.w, d: K.d, rest }; if (!wide) px = x0 + tot - pw / 2; mx = wide ? x0 + K.w + MOUSE * 0.56 : px;
  } else if (lap && !wide) { pw = Math.min(ps[0], (w - uw) / 2 - 30); px = uw / 2 + 18 + pw / 2; mx = px; pd = Math.min(ps[1], d - 80); pz = Math.min(edge - pd / 2 - 22, ud / 2 - pd / 2 + 20); } else { if (lap) pw = Math.min(Math.max(pw, uw + 240), w - 20); mx = lap ? uw / 2 + 72 : px; }
  const mz = kb ? Math.min(kb.p[2] + 4, edge - 90) : lap ? Math.min(pz + 14, edge - 100) : pz + 8, up = lap ? STAND[s.lap.stand] + (onPad ? 4.1 : 0) : 0, x1 = Math.max(uw / 2, mx + 60, fx + fw / 2), xl = Math.min(-uw / 2, kb ? kb.p[0] - kb.w / 2 : 0, fx - fw / 2), scr = lap ? up + uh + m.size * 25.4 / Math.hypot(m.asp, 1) : mo ? my + sh / 2 : uh;
  return { w, d, cx: fx, cz, top: 0, floor: -DESK_H, onDesk: true, side, free: w, fx, mons, pad: { p: [px, 0, pz], w: pw, d: pd, r: p.hard ? 14 : 10 }, mouse: { p: [mx, 4.4, mz], ry: -0.06 }, kb, sw, sh, fw, tilt: lap ? 0.42 : 0.15, unit: [0, up, 0], uw, ud, uh, stand: up, box: { x0: fx - w / 2, x1: fx + w / 2, y0: -330, y1: Math.max(scr, uh) + 20, z0, z1: edge }, view: { x0: xl - 30, x1: x1 + 30, y0: -30, y1: scr + 16, z0: -ud / 2, z1: edge }, rect: [fx - w / 2, z0, fx + w / 2, edge] };
}

export function computeSetup(s) {
  if (s.mode !== 'pc') return computeBench(s);
  const u = s.setup, m = byId(MONITORS, u.monitor), k = byId(DESKS, u.desk), p = byId(PADS, u.pad), [D, H, W] = byId(CASES, s.case.id).dims;
  const w = u.deskW, d = k.depth, onDesk = u.spot !== 'floor', side = u.spot === 'left' ? -1 : 1, top = onDesk ? 0 : DESK_H, floor = top - DESK_H;
  const cx = onDesk ? -side * (w / 2 - D / 2 - EDGE) : -(w / 2 + D / 2 + 70);
  const back = Math.max(W / 2 + 70, Math.min(D / 2 + 20, d / 2)), cz = onDesk ? d / 2 - back : 0;
  const free = onDesk ? w - D - EDGE - GAP : w, fx = onDesk ? cx - side * (w - free) / 2 : cx;
  const [sw, sh] = screenSize(m), fw = footprint(m), mz = cz - d / 2 + Math.min(185, d * 0.27), my = top + 118 + sh / 2, mons = [];
  if (u.count === 2) for (const q of [-1, 1]) mons.push({ p: [fx + q * (fw * Math.cos(TILT) / 2 + 3), my, mz + Math.sin(TILT) * fw * 0.25], ry: -q * TILT });
  else mons.push({ p: [fx, my, mz], ry: 0 });
  const ps = PAD_SIZES[u.padSize], pd = Math.min(ps[1], d - 230), K = s.kb.on ? kbSize(kbSpec(s)) : null, desk = ps[0] >= 700, edge = cz + d / 2;
  let pw = Math.min(ps[0], free - 24), px = fx, mx = fx + (pw > 600 ? pw * 0.2 : 0), kb = null;
  if (K) {
    // แผ่นใหญ่รองทั้งคีย์บอร์ดและเมาส์ แผ่นเล็กวางข้างคีย์บอร์ดเฉพาะใต้เมาส์
    if (!desk) pw = Math.max(BESIDE, Math.min(ps[0], free - 40 - K.w)); const tot = desk ? K.w + MOUSE : K.w + 16 + pw, x0 = fx - tot / 2, rest = s.kb.rest === 'none' ? 0 : 82;
    kb = { p: [x0 + K.w / 2, top + (desk ? 4.1 : 0), Math.max(edge - 52 - rest - K.d / 2, edge - pd - 22 + K.d / 2)], w: K.w, d: K.d, rest }; if (!desk) px = x0 + tot - pw / 2; mx = desk ? x0 + K.w + MOUSE * 0.56 : px;
  }
  const pad = { p: [px, top, edge - pd / 2 - 22], w: pw, d: pd, r: p.hard ? 14 : 10 }, mouse = { p: [mx, top + 4.4, kb ? Math.min(kb.p[2] + 4, edge - 90) : pad.p[2] + 14], ry: -0.06 };
  const x0 = Math.min(cx - w / 2, -D / 2), x1 = Math.max(cx + w / 2, D / 2), yT = Math.max(top + 118 + sh + 20, H + 14);
  return { w, d, cx, cz, top, floor, onDesk, side, free, fx, mons, pad, mouse, kb, sw, sh, fw, box: { x0, x1, y0: onDesk ? -330 : 0, y1: yT, z0: cz - d / 2, z1: cz + d / 2 }, rect: [cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2] };
}
