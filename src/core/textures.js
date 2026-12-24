import * as THREE from 'three';
import { rng } from './builder.js';

const cache = new Map();
const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
export function tex(c, { srgb = true, rep = null, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  t.anisotropy = aniso;
  return t;
}
function heightToNormal(H, w, h, k) {
  const [c, x] = canvas(w, h), im = x.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const a = H[j * w + (i + 1) % w] - H[j * w + (i + w - 1) % w], b = H[((j + 1) % h) * w + i] - H[((j + h - 1) % h) * w + i], o = (j * w + i) * 4;
    im.data[o] = 128 - a * k; im.data[o + 1] = 128 + b * k; im.data[o + 2] = 255; im.data[o + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  return c;
}
/* ผิวพ่นสีฝุ่น */
export const grainNormal = () => memo('grain', () => {
  const N = 256, r = rng(3); let H = new Float32Array(N * N).map(() => r());
  for (let p = 0; p < 2; p++) { const K = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let s = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) s += H[((j + a + N) % N) * N + (i + b + N) % N]; K[j * N + i] = s / 9; } H = K; }
  return tex(heightToNormal(H, N, N, 150), { srgb: false, rep: [1, 1] });
});
/* โลหะปัดเสี้ยน */
export const brushed = () => memo('brushed', () => {
  const [c, x] = canvas(512, 512), r = rng(5);
  x.fillStyle = '#909090'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5200; i++) { const v = 90 + r() * 120 | 0; x.fillStyle = `rgba(${v},${v},${v},.28)`; x.fillRect(r() * 512 - 60, r() * 512 | 0, 80 + r() * 260, 1); }
  return tex(c, { srgb: false, rep: [1, 1] });
});
/* ตะแกรงรูหกเหลี่ยม */
export const perf = (kind = 'hex') => memo('perf' + kind, () => {
  const W = 128, H = kind === 'hex' ? 222 : 128, [c, x] = canvas(W, H);
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#000';
  const hole = (a, b, r, n) => { x.beginPath(); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * Math.PI * 2; x.lineTo(a + Math.cos(t) * r, b + Math.sin(t) * r); } x.fill(); };
  if (kind === 'hex') { const s = W / 2; for (const [a, b] of [[0, 0], [W, 0], [0, H], [W, H], [W / 2, H / 2]]) { hole(a, b, s * 0.86, 6); } }
  else if (kind === 'dot') { for (const [a, b] of [[0, 0], [W, 0], [0, H], [W, H], [W / 2, H / 2]]) hole(a, b, 38, 20); }
  else { x.fillRect(14, 0, W - 28, H); }
  const t = tex(c, { srgb: false, rep: [1, 1] });
  t.userData = { ratio: H / W };
  return t;
});

/* แผงวงจรพร้อมลายทองแดงและซิลก์สกรีน */
export function pcbTexture(color, W, H, seed = 1) {
  return memo(`pcb${color}${W}x${H}${seed}`, () => {
    const S = 4, [c, x] = canvas(W * S, H * S), r = rng(seed * 31 + W);
    const base = new THREE.Color(color), lum = base.r * 0.3 + base.g * 0.6 + base.b * 0.1, lite = lum > 0.4;
    x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
    const trace = lite ? 'rgba(120,125,135,.34)' : 'rgba(150,158,172,.15)', via = lite ? 'rgba(110,112,120,.55)' : 'rgba(190,170,120,.34)';
    x.lineCap = 'round'; x.lineJoin = 'round';
    for (let i = 0; i < 190; i++) {
      let px = r() * c.width, py = r() * c.height; const n = 2 + r() * 7 | 0, d = r() < 0.5, gap = 5;
      const segs = []; let dir = d ? 0 : 2;
      for (let k = 0; k < 4; k++) { segs.push([dir, 30 + r() * 170]); dir = (dir + (r() < 0.5 ? 1 : 7)) % 8; }
      x.strokeStyle = trace; x.lineWidth = 1.6;
      for (let q = 0; q < n; q++) {
        x.beginPath(); let a = px + (d ? 0 : q * gap), b = py + (d ? q * gap : 0); x.moveTo(a, b);
        for (const [dr, l] of segs) { a += Math.cos(dr * Math.PI / 4) * l; b += Math.sin(dr * Math.PI / 4) * l; x.lineTo(a, b); }
        x.stroke(); x.fillStyle = via; x.beginPath(); x.arc(a, b, 2.4, 0, 7); x.fill();
      }
    }
    x.fillStyle = via; for (let i = 0; i < 700; i++) { x.beginPath(); x.arc(r() * c.width, r() * c.height, 1.8, 0, 7); x.fill(); }
    x.fillStyle = lite ? 'rgba(40,42,48,.75)' : 'rgba(225,228,235,.62)'; x.strokeStyle = x.fillStyle; x.lineWidth = 1.2; x.font = '600 11px monospace';
    for (let i = 0; i < 150; i++) { const a = r() * c.width, b = r() * c.height; x.fillText('RCLUQD'[r() * 6 | 0] + (r() * 900 + 10 | 0), a, b); if (r() < 0.45) x.strokeRect(a - 2, b + 4, 14 + r() * 26, 9 + r() * 12); }
    return tex(c);
  });
}
/* ข้อความโปร่งใส ใช้เป็นสกรีนโลโก้ */
export function textTexture(lines, { color = '#fff', size = 96, weight = 700, spacing = 0, font = 'Chakra Petch', italic = false, align = 'center' } = {}) {
  lines = [].concat(lines);
  return memo(`txt${lines.join('|')}${color}${size}${weight}${spacing}${font}${italic}${align}`, () => {
    const f = `${italic ? 'italic ' : ''}${weight} ${size}px "${font}", "IBM Plex Sans Thai", sans-serif`;
    const [m, mx] = canvas(8, 8); mx.font = f; mx.letterSpacing = `${spacing}px`;
    const w = Math.ceil(Math.max(...lines.map((l) => mx.measureText(l).width)) + size * 0.3), h = Math.ceil(size * 1.16 * lines.length);
    const [c, x] = canvas(w, h); x.font = f; x.letterSpacing = `${spacing}px`; x.fillStyle = color; x.textBaseline = 'middle'; x.textAlign = align;
    lines.forEach((l, i) => x.fillText(l, align === 'center' ? w / 2 : size * 0.12, size * 1.16 * (i + 0.53)));
    const t = tex(c); t.userData = { ratio: w / h };
    return t;
  });
}
export function woodTexture(kind = 'walnut') {
  return memo('wood' + kind, () => {
    const pal = { walnut: ['#5b3b26', '#3b2416', '#7b5538'], oak: ['#b98f62', '#94683f', '#d3ac7f'], dark: ['#2b211b', '#1a1310', '#3b2e26'], floor: ['#8d6746', '#6d4b30', '#a57e59'] }[kind];
    const [c, x] = canvas(1024, 1024), r = rng(kind.length * 13);
    x.fillStyle = pal[0]; x.fillRect(0, 0, 1024, 1024);
    const planks = kind === 'floor' ? 6 : 1, pw = 1024 / planks;
    for (let p = 0; p < planks; p++) {
      x.save(); x.beginPath(); x.rect(0, p * pw, 1024, pw); x.clip();
      x.fillStyle = r() < 0.5 ? pal[1] : pal[2]; x.globalAlpha = r() * 0.3; x.fillRect(0, p * pw, 1024, pw);
      for (let i = 0; i < 1500 / planks + 160; i++) {
        const y = p * pw + r() * pw, a = 3 + r() * 9; x.globalAlpha = 0.05 + r() * 0.16; x.strokeStyle = r() < 0.6 ? pal[1] : pal[2]; x.lineWidth = 0.6 + r() * 1.8;
        x.beginPath(); for (let k = 0; k <= 16; k++) x.lineTo(k * 64, y + Math.sin(k * 0.39269908 * (1 + (i % 2)) + i % 7) * a); x.stroke();
      }
      x.restore();
      if (planks > 1) { x.globalAlpha = 0.65; x.fillStyle = '#1b120c'; x.fillRect(0, p * pw, 1024, 3); x.fillRect((p * 397) % 1024, p * pw, 3, pw); }
    }
    x.globalAlpha = 1;
    return tex(c, { rep: [1, 1] });
  });
}
export const noiseTexture = (a, b, scale = 1, seed = 4) => memo(`nz${a}${b}${scale}${seed}`, () => {
  const [c, x] = canvas(512, 512), r = rng(seed); x.fillStyle = a; x.fillRect(0, 0, 512, 512); x.fillStyle = b;
  for (let i = 0; i < 26000; i++) { x.globalAlpha = r() * 0.3; x.fillRect(r() * 512, r() * 512, scale * (1 + r() * 2), scale * (1 + r())); }
  return tex(c, { rep: [1, 1] });
});
/* จุดเบลอวงกลมใช้ทำเงานุ่มและแสงฟุ้ง */
export const blob = (pow = 1) => memo('blob' + pow, () => {
  const [c, x] = canvas(256, 256), im = x.createImageData(256, 256);
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const d = Math.hypot(i - 127.5, j - 127.5) / 127.5, a = Math.max(0, 1 - d), o = (j * 256 + i) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = 255; im.data[o + 3] = 255 * Math.pow(a * a * (3 - 2 * a), pow); }
  x.putImageData(im, 0, 0); return tex(c, { srgb: false });
});
/* เงาสี่เหลี่ยมขอบนุ่มใต้ตัวเครื่อง */
export const boxShadow = () => memo('bsh', () => {
  const N = 256, [c, x] = canvas(N, N), im = x.createImageData(N, N), ss = (a) => { a = Math.min(1, Math.max(0, a)); return a * a * (3 - 2 * a); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = Math.abs(i / N * 2 - 1), b = Math.abs(j / N * 2 - 1), dx = Math.max(0, a - 0.55), dy = Math.max(0, b - 0.55), d = Math.hypot(dx, dy) / 0.45; im.data[(j * N + i) * 4 + 3] = 235 * Math.pow(ss(1 - d), 1.5); }
  x.putImageData(im, 0, 0); return tex(c, { srgb: false });
});
export const finTexture = () => memo('fin', () => {
  const [c, x] = canvas(64, 32); x.fillStyle = '#0a0a0b'; x.fillRect(0, 0, 64, 32); x.strokeStyle = '#6d7078'; x.lineWidth = 2.4;
  x.beginPath(); for (let i = -1; i < 9; i++) { x.moveTo(i * 8, 32); x.lineTo(i * 8 + 4, 0); x.lineTo(i * 8 + 8, 32); } x.stroke();
  return tex(c, { rep: [1, 1] });
});

/* ลายทอคาร์บอน */
export const carbonTexture = () => memo('carbon', () => {
  const N = 256, C = 32, [c, x] = canvas(N, N);
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const up = ((i + j) % 4) < 2, g = up ? x.createLinearGradient(i * C, 0, i * C + C, 0) : x.createLinearGradient(0, j * C, 0, j * C + C); g.addColorStop(0, '#15161a'); g.addColorStop(0.5, up ? '#33363d' : '#282a30'); g.addColorStop(1, '#15161a'); x.fillStyle = g; x.fillRect(i * C, j * C, C, C); }
  return tex(c, { rep: [1, 1] });
});
