import { iconImg } from './icons.js';

const PAL = {
  bloom: { bg: ['#dcebfa', '#a9cdf2', '#6fa9ea'], p: ['#0a2fc0', '#1f6cf0', '#7cc4ff'] }, night: { bg: ['#0a1226', '#0b1a3c', '#050914'], p: ['#04115e', '#1546d8', '#58a6ff'] },
  sunset: { bg: ['#3a2a6b', '#d2607a', '#ffc07a'] }, flow: { bg: ['#1c1140', '#3b1f7a', '#0e0a26'], p: ['#3a1bb0', '#a03ff0', '#ff8fd0'] },
};
const mix = (a, b, t) => { const q = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = q(a), y = q(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`; };
/* กลีบผ้าซ้อนกันจากกลางภาพ แต่ละกลีบไล่สีเข้มไปสว่างแล้วเดินขอบแสง */
function petals(x, W, H, P) {
  const R = Math.min(W, H) * 0.47, cx = W / 2, cy = H * 0.53, N = 13;
  for (const [ring, k] of [[0, 1], [1, 0.7], [2, 0.42]]) for (let i = 0; i < N - ring * 3; i++) {
    const n = N - ring * 3, a = (i / n) * Math.PI * 2 + ring * 0.33 + 0.2, r = R * k * (1 + 0.1 * Math.sin(i * 2.3 + ring)), w = r * (0.4 + 0.08 * Math.cos(i * 1.7)), t = 0.5 + 0.5 * Math.cos(a + 2.2); x.save(); x.translate(cx, cy); x.rotate(a);
    x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(r * 0.3, -w * 0.95, r * 0.95, -w * 0.9, r, -w * 0.1); x.bezierCurveTo(r * 1.02, w * 0.4, r * 0.55, w * 0.5, 0, 0); const g = x.createLinearGradient(r * 0.45, -w * 0.8, r * 0.6, w * 0.42); g.addColorStop(0, mix(P[1], P[2], 0.25 + t * 0.7)); g.addColorStop(0.42, mix(P[0], P[1], 0.45 + t * 0.55)); g.addColorStop(1, mix(P[0], P[1], t * 0.35));
    x.shadowColor = 'rgba(0,10,60,.4)'; x.shadowBlur = R * 0.07; x.fillStyle = g; x.fill(); x.shadowBlur = 0; x.clip(); const s = x.createLinearGradient(0, 0, r, 0); s.addColorStop(0, mix(P[0], P[0], 0)); s.addColorStop(0.5, 'rgba(0,0,0,0)'); x.globalAlpha = 0.65; x.fillStyle = s; x.fillRect(0, -w, r * 1.1, w * 2); x.globalAlpha = 0.55 * (0.35 + t); x.lineWidth = R * 0.012; x.strokeStyle = mix(P[2], '#ffffff', 0.45); x.beginPath(); x.moveTo(r * 0.12, -w * 0.28); x.bezierCurveTo(r * 0.35, -w * 0.9, r * 0.95, -w * 0.88, r, -w * 0.1); x.stroke(); x.restore();
  }
}
export function drawWall(x, W, H, kind) {
  const c = PAL[kind] || PAL.bloom, g = kind === 'sunset' ? x.createLinearGradient(0, 0, 0, H) : x.createRadialGradient(W / 2, H * 0.5, 0, W / 2, H * 0.5, Math.hypot(W, H) * 0.55); c.bg.forEach((q, i) => g.addColorStop(i / 2 * (kind === 'sunset' ? 0.75 : 1), q)); x.fillStyle = g; x.fillRect(0, 0, W, H);
  if (kind === 'sunset') { const s = x.createRadialGradient(W * 0.62, H * 0.56, 0, W * 0.62, H * 0.56, H * 0.5); s.addColorStop(0, '#fff3c8'); s.addColorStop(0.13, '#ffe2a0'); s.addColorStop(0.15, 'rgba(255,200,130,.5)'); s.addColorStop(1, 'rgba(255,170,120,0)'); x.fillStyle = s; x.fillRect(0, 0, W, H); for (let i = 0; i < 6; i++) { const t = i / 5; x.fillStyle = mix('#c56a86', '#1a1238', t); x.beginPath(); x.moveTo(0, H); for (let u = 0; u <= 160; u++) { const a = u / 160 * (W / H) * (2.2 + i * 0.5) + i * 7.3; x.lineTo(u / 160 * W, H * (0.58 + i * 0.075 - 0.085 * Math.abs(Math.sin(a * 1.1)) * (1 - t * 0.35) - 0.03 * Math.sin(a * 2.7 + i) - 0.01 * Math.sin(a * 7.1))); } x.lineTo(W, H); x.fill(); } return; }
  if (kind === 'flow') { for (let i = 0; i < 26; i++) { const t = i / 25, y = H * (0.12 + t * 0.85), A = H * 0.2; x.beginPath(); x.moveTo(-10, y + A * Math.sin(t * 3)); x.bezierCurveTo(W * 0.3, y - A * 1.6 * Math.cos(t * 2.4), W * 0.62, y + A * 1.5 * Math.cos(t * 2), W + 10, y - A * Math.sin(1 + t * 2.4)); x.lineTo(W + 10, H + 10); x.lineTo(-10, H + 10); const q = x.createLinearGradient(0, y - A, W, y + A); q.addColorStop(0, mix(c.p[0], '#0e0a26', t * 0.8)); q.addColorStop(0.55, mix(c.p[1], '#1c1140', t * 0.75)); q.addColorStop(1, mix(c.p[2], '#2a1360', t * 0.8)); x.globalAlpha = 0.5; x.fillStyle = q; x.fill(); } x.globalAlpha = 1; return; }
  petals(x, W, H, c.p);
}
export const clock = (d = new Date()) => [d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }), d.toLocaleDateString('th-TH', { day: 'numeric', month: 'numeric', year: 'numeric' })];
export const DESK = [['pc', 'This PC'], ['bin', 'Recycle Bin'], ['edge', 'Edge'], ['note', 'Notepad'], ['task', 'Task Manager'], ['set', 'Settings']].map(([k, t]) => [k === 'note' ? 'notepad' : k, t]);
export const TASK = ['start', 'files', 'edge', 'notepad', 'task', 'set'];
/* เดสก์ท็อปทั้งหน้าสำหรับจอสามมิติ ขนาดไอคอนเท่ากับหน้าต่างจริงที่ความสูง 900 */
export async function drawDesk(x, W, H, { wall, dark, items = [] }) {
  const k = H / 900, ic = Object.fromEntries(await Promise.all([...new Set([...TASK, ...DESK.map((d) => d[0]), 'folder', 'note'])].map(async (n) => [n, await iconImg(n)]))), at = (n, X, Y, S) => { if (ic[n]) x.drawImage(ic[n], X, Y, S, S); };
  drawWall(x, W, H, wall); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'; x.shadowColor = 'rgba(0,0,0,.75)'; const rows = Math.max(1, Math.floor(840 / 92)); [...DESK, ...items].slice(0, rows * Math.floor(W / k / 88)).forEach(([n, t], i) => { const X = Math.floor(i / rows) * 88 * k, Y = (6 + (i % rows) * 92) * k; x.shadowBlur = 0; at(n, X + 28 * k, Y + 8 * k, 44 * k); x.shadowBlur = 5 * k; x.font = `${13 * k}px "Segoe UI",sans-serif`; x.fillText(t.length > 12 ? `${t.slice(0, 11)}…` : t, X + 50 * k, Y + 70 * k); }); x.shadowBlur = 0;
  x.fillStyle = dark ? 'rgba(28,30,38,.92)' : 'rgba(238,243,250,.92)'; x.fillRect(0, H - 48 * k, W, 48 * k); x.fillStyle = dark ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.12)'; x.fillRect(0, H - 48 * k, W, k); TASK.forEach((n, i) => at(n, W / 2 + (i - TASK.length / 2) * 46 * k + 10 * k, H - 37 * k, 26 * k));
  const [a, b] = clock(); x.fillStyle = dark ? '#fff' : '#1b1b1b'; x.textAlign = 'right'; x.font = `${12.5 * k}px "Segoe UI","Leelawadee UI",sans-serif`; x.fillText(a, W - 16 * k, H - 28 * k); x.fillText(b, W - 16 * k, H - 11 * k);
}
