import { Builder, cbox, tube, plane } from '../core/builder.js';
import { plastic, rubber } from '../core/materials.js';
import { ledMat } from '../core/led.js';
import * as THREE from 'three';

/* มัดสายถักแยกเส้น: แต่ละเส้นขนานไปตามเส้นทางเดียวกัน */
function bundle(B, path, cols, rows, side, up, o) {
  const pit = o.type === 'stock' ? 2.5 : 3.7, r = o.type === 'stock' ? 1.15 : 1.72, m = [plastic(o.type === 'stock' ? '#101113' : o.a, 0.78), plastic(o.type === 'stock' ? '#101113' : o.b, 0.78)];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const a = (i - (cols - 1) / 2) * pit, b = (j - (rows - 1) / 2) * pit;
    B.add(tube(path.map((p, k) => { const w = k === 0 || k === path.length - 1 ? 1 : 1 + (j * 0.06); return [p[0] + side[0] * a * w + up[0] * b, p[1] + side[1] * a * w + up[1] * b, p[2] + side[2] * a * w + up[2] * b]; }), r, 26, 6), m[(i + j) % 4 === 0 || (o.pattern === 'half' && i < cols / 2) ? 1 : 0]);
  }
  if (o.type !== 'stock') { const c = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p))); for (const t of [0.24, 0.52]) { const p = c.getPointAt(t), d = c.getTangentAt(t), M = new THREE.Matrix4().makeBasis(new THREE.Vector3(...side), d.clone(), new THREE.Vector3(...side).cross(d).normalize()), e = new THREE.Euler().setFromRotationMatrix(M); B.add(cbox(cols * pit + 3, 2.4, rows * pit + 3, 0.7), plastic('#1a1b1e', 0.4), { p: p.toArray(), r: [e.x, e.y, e.z] }); } }
}
/* แผ่นไฟแบบ Strimer วางทับแนวสาย */
function strimer(B, path, side, w, lines) {
  const c = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p))), N = 30, S = new THREE.Vector3(...side), led = ledMat('cables', 'strip', { gain: 2, double: true });
  for (let l = 0; l < lines; l++) {
    const off = (l - (lines - 1) / 2) * (w / lines), hw = w / lines * 0.34, pos = [], nor = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) { const t = i / N, p = c.getPointAt(t), T = c.getTangentAt(t), n = S.clone().cross(T).normalize().multiplyScalar(-1); if (n.z < -0.01) n.negate(); p.addScaledVector(n, 4.4); for (const s of [-1, 1]) { const q = p.clone().addScaledVector(S, off + s * hw); pos.push(q.x, q.y, q.z); nor.push(n.x, n.y, n.z); uv.push(t, s * 0.5 + 0.5); } if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); B.add(g, led, { led: 'uv' });
  }
}
export function buildCables(L, A, gpuPower, o) {
  const B = new Builder(), [bx, by, bz] = L.board, blk = plastic('#0d0e10', 0.45), type = { ...o, type: o.type === 'strimer' ? 'sleeved' : o.type };
  // 24 พิน
  const ax = bx + A.atx24[0], ay = by - A.atx24[1], az = bz + 14, gx = Math.min(L.boardR + 11, L.xF - 16);
  B.add(cbox(10, 53, 15, 0.8), blk, { p: [ax, ay, az + 6] });
  const p24 = [[ax, ay, az + 12], [ax + 3, ay, az + 26], [ax + 15, ay - 2, az + 27], [gx + 3, ay - 6, az + 8], [gx + 2, ay - 8, L.trayZ - 4]];
  bundle(B, p24, 12, 2, [0, 1, 0], [0.7, 0, 0.3], type);
  // EPS
  const ex = bx + A.eps[0] + 14, ey = by - 6; for (const k of A.W > 200 ? [0, 20] : [0]) { B.add(cbox(18, 9, 14, 0.8), blk, { p: [ex + k, ey, bz + 20] }); bundle(B, [[ex + k, ey, bz + 26], [ex + k, ey + 3, bz + 36], [ex + k, ey + 13, bz + 32], [ex + k, ey + 16, bz + 12], [ex + k, ey + 16, L.trayZ - 3]], 4, 2, [1, 0, 0], [0, 0.6, 0.6], type); }
  // การ์ดจอ
  if (gpuPower) {
    const { p, vertical, pin12 } = gpuPower, [x, y, z] = p, cols = pin12 ? 6 : 8;
    const pg = vertical ? [[x, y + 4, z], [x, y + 24, z + 2], [x + 12, y + 32, z - 22], [x + 30, y + 14, L.trayZ + 30], [x + 34, y, L.trayZ - 3]] : [[x, y, z + 4], [x, y - 2, z + 20], [x + 5, y - 30, z + 17], [x + 18, y - 74, z - 50], [Math.min(x + 40, L.boardR + 10), Math.max(L.floor + 14, y - 96), L.trayZ - 3]];
    B.add(vertical ? cbox(cols * 3.7 + 2, 12, 9, 0.8) : cbox(cols * 3.7 + 2, 9, 12, 0.8), blk, { p: vertical ? [x, y + 4, z] : [x, y, z + 4] });
    bundle(B, pg, cols, 2, [1, 0, 0], vertical ? [0, 0.3, 0.8] : [0, 0.8, 0.3], type);
    if (o.type === 'strimer') strimer(B, pg, [1, 0, 0], cols * 4 + 4, 6);
  }
  if (o.type === 'strimer') strimer(B, p24, [0, 1, 0], 52, 12);
  void plane; void rubber;
  return B.build('cables');
}
