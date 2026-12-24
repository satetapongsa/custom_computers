import { MONITORS, DESKS, PADS, PAD_SIZES, CASES, DESK_H, footprint, screenSize, byId } from '../data/index.js';
/* ตำแหน่งชุดโต๊ะคอม (มิลลิเมตร) ตัวเครื่องอยู่จุดกำเนิดเสมอ โต๊ะเลื่อนเข้าหาเครื่อง */
const EDGE = 40, GAP = 34, TILT = 0.2;
export const monWidth = (m, n) => (n === 2 ? Math.round(2 * footprint(m) * Math.cos(TILT)) + 10 : footprint(m));
/* ความกว้างโต๊ะน้อยสุดที่วางของได้ครบ */
export const deskNeed = (m, n, spot, c) => monWidth(m, n) + 40 + (spot === 'floor' ? 0 : c.dims[0] + EDGE + GAP);

export function computeSetup(s) {
  const u = s.setup, m = byId(MONITORS, u.monitor), k = byId(DESKS, u.desk), p = byId(PADS, u.pad), [D, H, W] = byId(CASES, s.case.id).dims;
  const w = u.deskW, d = k.depth, onDesk = u.spot !== 'floor', side = u.spot === 'left' ? -1 : 1, top = onDesk ? 0 : DESK_H, floor = top - DESK_H;
  const cx = onDesk ? -side * (w / 2 - D / 2 - EDGE) : -(w / 2 + D / 2 + 70);
  const back = Math.max(W / 2 + 70, Math.min(D / 2 + 20, d / 2)), cz = onDesk ? d / 2 - back : 0;
  const free = onDesk ? w - D - EDGE - GAP : w, fx = onDesk ? cx - side * (w - free) / 2 : cx;
  const [sw, sh] = screenSize(m), fw = footprint(m), mz = cz - d / 2 + Math.min(185, d * 0.27), my = top + 118 + sh / 2, mons = [];
  if (u.count === 2) for (const q of [-1, 1]) mons.push({ p: [fx + q * (fw * Math.cos(TILT) / 2 + 3), my, mz + Math.sin(TILT) * fw * 0.25], ry: -q * TILT });
  else mons.push({ p: [fx, my, mz], ry: 0 });
  const ps = PAD_SIZES[u.padSize], pw = Math.min(ps[0], free - 24), pd = Math.min(ps[1], d - 230), pad = { p: [fx, top, cz + d / 2 - pd / 2 - 22], w: pw, d: pd, r: p.hard ? 14 : 10 };
  const mouse = { p: [fx + (pw > 600 ? pw * 0.2 : 0), top + 4.4, pad.p[2] + 14], ry: -0.06 };
  const x0 = Math.min(cx - w / 2, -D / 2), x1 = Math.max(cx + w / 2, D / 2), yT = Math.max(top + 118 + sh + 20, H + 14);
  return { w, d, cx, cz, top, floor, onDesk, side, free, fx, mons, pad, mouse, sw, sh, fw, box: { x0, x1, y0: onDesk ? -330 : 0, y1: yT, z0: cz - d / 2, z1: cz + d / 2 }, rect: [cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2] };
}
