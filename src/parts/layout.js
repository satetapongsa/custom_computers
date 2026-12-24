import { BOARD_SIZE } from '../data/board.js';
/* คำนวณตำแหน่งทุกชิ้นเป็นมิลลิเมตร: +x หน้าเครื่อง, +y บน, +z ฝั่งกระจก พื้น = 0 */
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function radSpots(c) {
  const [D, H] = c.dims, out = [];
  if (c.slots.top) out.push(['top', D - 30]);
  if (c.kind === 'dual' && c.slots.side) out.push(['side', H - 40]);
  if (c.kind === 'tower' && c.slots.front) out.push(['front', H - 28]);
  return out;
}
/* ขนาดหม้อน้ำที่ใส่ได้จริงในแต่ละตำแหน่ง */
export function radFits(c, size) { return radSpots(c).filter(([, room]) => size + 34 <= room).map(([k]) => k); }

export function computeLayout(c, board, cooler, opt) {
  const [D, H, W] = c.dims, foot = 14, dual = c.kind === 'dual', chamber = dual ? clamp(W - 188, 48, 120) : 24;
  const L = { D, H, W, foot, dual, xR: -D / 2 + 3, xF: D / 2 - 3, yB: foot + 4, yT: foot + H - 4, zG: W / 2 - 4, zB: -W / 2 + 3, trayZ: -W / 2 + chamber };
  L.main = L.zG - L.trayZ;
  L.shroud = dual ? 0 : L.yB + 92;
  const base = dual ? L.yB + 30 : L.shroud + (c.openFloor && c.slots.bottom ? 31 : 5);
  L.floor = dual ? L.yB : L.shroud;
  const boardTop = Math.max(L.yT - 60, base + 305);
  L.boardTop = Math.min(boardTop, L.yT - 14);
  L.board = [L.xR + 9, L.boardTop, L.trayZ + 7];
  const [bw] = BOARD_SIZE[board.form]; L.boardR = L.board[0] + bw;
  const midX = (L.xR + L.xF) / 2, midZ = L.trayZ + L.main / 2 + 6;

  // หม้อน้ำ
  const isRad = cooler.type !== 'air';
  let rad = null;
  if (isRad) {
    const fits = radFits(c, opt.radSize), spot = fits.includes(opt.radSpot) ? opt.radSpot : fits[0];
    if (spot) rad = { spot, size: opt.radSize, f: opt.radSize % 140 === 0 ? 140 : 120, thick: cooler.thick ? 52 : 27 };
  }
  L.rad = rad;

  // ช่องพัดลม
  const S = [], fs = c.size, T = 25;
  const row = (n, s, fn) => { for (let i = 0; i < n; i++) fn((i - (n - 1) / 2) * s, s); };
  const use = opt.fans;
  const small = (room, n, s) => { while (s > 120 && n * s > room) s = s > 140 ? 140 : 120; while (n > 1 && n * s > room) n--; return [n, s]; };
  const cap = (s) => (s === 160 || s === 170 || s === 200 ? s : s);
  if (c.slots.top || rad?.spot === 'top') {
    const y0 = L.yT - 3;
    if (rad?.spot === 'top') { rad.p = [midX - 4, y0 - rad.thick / 2, midZ]; row(rad.size / rad.f, rad.f, (d, s) => S.push({ at: 'top', rad: true, p: [midX - 8 + d, y0 - rad.thick - T * s / 240 - 1, midZ], r: [Math.PI / 2, 0, 0], s: s / 120, ex: [0, 120, 0] })); }
    else if (use.top) { const [n, s] = small(D - 40, c.slots.top, Math.min(140, fs)); row(n, s, (d) => S.push({ at: 'top', p: [midX + d, y0 - T * s / 240, midZ], r: [Math.PI / 2, 0, 0], s: s / 120, ex: [0, 120, 0] })); }
  }
  const yMid = (L.yB + L.yT) / 2;
  if (dual && c.slots.side) {
    const s0 = rad?.spot === 'side' ? rad.f : 120, x = clamp((L.boardR + L.xF) / 2 + 6, L.boardR + 10, L.xF - s0 / 2 - 8), z = L.trayZ + 3;
    L.sideX = x;
    if (cooler.type === 'loop' && /distro/i.test(cooler.name) && rad?.spot !== 'side') L.distro = { p: [x, yMid, z + 6], w: 124, h: 380 > H - 60 ? H - 70 : 380 };
    else if (rad?.spot === 'side') { rad.p = [x, yMid + 4, z + rad.thick / 2]; row(rad.size / rad.f, rad.f, (d, s) => S.push({ at: 'side', rad: true, p: [x, yMid + d, z + rad.thick + T * s / 240 + 1], r: [0, 0, 0], s: s / 120, ex: [150, 0, 0] })); }
    else if (use.side) { const [n, s] = small(H - 50, c.slots.side, 120); row(n, s, (d) => S.push({ at: 'side', p: [x, yMid + d, z + T * s / 240], r: [0, 0, 0], s: s / 120, ex: [150, 0, 0] })); }
  }
  if (!dual && c.slots.front) {
    const [n, s] = small(H - 24, c.slots.front, cap(fs)), sc = s / 120, x = L.xF - 10 - T * Math.min(sc, 1.2) / 2;
    if (rad?.spot === 'front') { rad.p = [L.xF - 12 - T - rad.thick / 2, yMid + 2, midZ - 4]; row(rad.size / rad.f, rad.f, (d, q) => S.push({ at: 'front', rad: true, p: [L.xF - 10 - T / 2, yMid + d, midZ - 4], r: [0, Math.PI / 2, 0], s: q / 120, ex: [190, 0, 0] })); }
    else if (use.front) row(n, s, (d) => S.push({ at: 'front', p: [x, yMid + d, midZ - 4], r: [0, Math.PI / 2, 0], s: Math.min(sc, (L.main - 4) / 120), ex: [190, 0, 0] }));
  }
  if (c.slots.bottom && use.bottom) { const y = L.floor + 3, [n, s] = small(D - 40, c.slots.bottom, dual ? Math.min(140, fs) : 120); row(n, s, (d) => S.push({ at: 'bottom', p: [midX + d + (dual ? 4 : 0), y + T * s / 240, midZ], r: [-Math.PI / 2, 0, 0], s: s / 120, ex: [0, -90, 0] })); }
  const rearY = L.boardTop - 64;
  if (c.slots.rear && use.rear) S.push({ at: 'rear', p: [L.xR + 16, rearY, Math.min(L.trayZ + 116, L.zG - 62)], r: [0, Math.PI / 2, 0], s: 1, ex: [-150, 0, 0] });
  L.rearFan = [rearY, Math.min(L.trayZ + 116, L.zG - 62)];
  L.fans = S;
  L.gpuEnd = Math.min(L.xF - 4, ...S.filter((f) => f.at === 'front').map((f) => f.p[0] - 13 * f.s), ...(rad?.spot === 'front' ? [rad.p[0] - rad.thick / 2] : [])) - 4;
  L.psu = dual ? { p: [L.xR + 82, L.yB + 82, (L.zB + L.trayZ) / 2], r: [Math.PI / 2, 0, 0], s: [1, Math.min(1, (chamber - 8) / 86), 1] } : { p: [L.xR + 82, L.yB + 45, L.zG - 14 - 75 - Math.max(0, (L.main - 172) / 2)], r: [0, 0, 0], s: [1, 1, 1] };
  return L;
}
