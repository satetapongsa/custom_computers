/* โจทย์คำนวณสั้นๆ ก่อนส่งข้อมูล คนทั่วไปไม่รู้สึก แต่บอทที่ยิงจำนวนมากต้องเสียเวลา */
const K = new Uint32Array(64), H0 = new Uint32Array(8); { let n = 2, i = 0; const f = (x) => (x - Math.floor(x)) * 2 ** 32; while (i < 64) { let p = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) { p = false; break; } if (p) { if (i < 8) H0[i] = f(Math.sqrt(n)); K[i++] = f(Math.cbrt(n)); } n++; } }
const W = new Uint32Array(64), rot = (x, n) => (x >>> n) | (x << (32 - n));
/* SHA-256 ของข้อความแอสกี คืนสองคำแรกก็พอสำหรับนับบิตศูนย์ */
export function sha256(text) {
  const l = text.length, N = ((l + 8) >> 6) + 1, M = new Uint32Array(N * 16), h = Uint32Array.from(H0); for (let i = 0; i < l; i++) M[i >> 2] |= text.charCodeAt(i) << (24 - (i % 4) * 8); M[l >> 2] |= 0x80 << (24 - (l % 4) * 8); M[N * 16 - 1] = l * 8;
  for (let b = 0; b < N; b++) { for (let i = 0; i < 16; i++) W[i] = M[b * 16 + i]; for (let i = 16; i < 64; i++) { const x = W[i - 15], y = W[i - 2]; W[i] = W[i - 16] + (rot(x, 7) ^ rot(x, 18) ^ (x >>> 3)) + W[i - 7] + (rot(y, 17) ^ rot(y, 19) ^ (y >>> 10)); } let [a, c, d, e, f, g, i2, j] = h; for (let i = 0; i < 64; i++) { const t1 = (j + (rot(f, 6) ^ rot(f, 11) ^ rot(f, 25)) + ((f & g) ^ (~f & i2)) + K[i] + W[i]) >>> 0, t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & c) ^ (a & d) ^ (c & d))) >>> 0; j = i2; i2 = g; g = f; f = (e + t1) >>> 0; e = d; d = c; c = a; a = (t1 + t2) >>> 0; } [a, c, d, e, f, g, i2, j].forEach((v, i) => { h[i] += v; }); }
  return h;
}
export const zeros = (h) => (h[0] ? Math.clz32(h[0]) : 32 + Math.clz32(h[1]));
export const passes = (c, n, bits) => zeros(sha256(`${c}:${n}`)) >= bits;
/* หาคำตอบเป็นช่วงสั้นๆ ไม่ให้ภาพกระตุก */
export async function solve(c, bits) { let n = 0; for (;;) { const t = performance.now(); while (performance.now() - t < 6) for (let i = 0; i < 64; i++, n++) if (passes(c, n, bits)) return n; await new Promise((r) => setTimeout(r, 0)); } }
