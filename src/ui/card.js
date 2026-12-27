import { score, card } from '../score.js';

/* การ์ดอวดสเปก วาดบนแคนวาสในเครื่องผู้ใช้ ไม่มีการส่งรูปออกไปไหน */
export const SITE = 'customcomputers.vercel.app', BY_MAX = 30;
export const SIZES = { tall: { name: 'แนวตั้ง', w: 1080, h: 1350, pic: [0, 0, 1080, 756] }, wide: { name: 'แนวนอน', w: 1920, h: 1080, pic: [0, 0, 1216, 1080] } };
const HEAD = '"Chakra Petch","IBM Plex Sans Thai",sans-serif', BODY = '"IBM Plex Sans Thai",sans-serif', INK = '#eceef2', MUTE = '#a0a6b3', BG = '#0d0e12', LINE = '#2a2d36';
/* แถวสเปกที่ขึ้นการ์ด ตัดชื่อเครื่องออกเพราะเป็นหัวเรื่องอยู่แล้ว */
export const rowsOf = (list, max) => list.filter(([k]) => !['เคส', 'โน้ตบุ๊ก'].includes(k)).slice(0, max);
/* ตัดอักขระควบคุมและอักขระสลับทิศออกจากชื่อ แล้วจำกัดความยาว */
export const cleanBy = (t) => [...String(t ?? '').replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cs}]/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, BY_MAX).join('');
/* ย่อข้อความให้พอดีความกว้าง โดยไม่ตัดกลางสระหรือวรรณยุกต์ */
const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('th', { granularity: 'grapheme' }) : null, chars = (t) => (seg ? [...seg.segment(t)].map((x) => x.segment) : [...t]);
export function clip(measure, t, w) { if (measure(t) <= w) return t; const a = chars(t); let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (measure(`${a.slice(0, m).join('').trimEnd()}…`) <= w) lo = m; else hi = m - 1; } return `${a.slice(0, lo).join('').trimEnd()}…`; }

/* pic คือฟังก์ชันที่คืนภาพสามมิติตามขนาดที่ขอ */
export function drawCard(s, list, { size = 'tall', by = '', pic }) {
  const Z = SIZES[size], c = document.createElement('canvas'), g = c.getContext('2d'), tall = size === 'tall', [px, py, pw, ph] = Z.pic, info = card(s); c.width = Z.w; c.height = Z.h;
  const text = (t, x, y, font, fill, w, align = 'left') => { g.font = font; g.fillStyle = fill; g.textAlign = align; g.fillText(w ? clip((q) => g.measureText(q).width, t, w) : t, x, y); };
  // ข้อความยาวย่อขนาดลงก่อน ถ้ายังไม่พอค่อยตัดท้าย
  const fit = (t, x, y, wt, px, fam, fill, w) => { let q = px; for (g.font = `${wt} ${q}px ${fam}`; q > px * 0.72 && g.measureText(t).width > w; g.font = `${wt} ${q}px ${fam}`) q--; text(t, x, y, g.font, fill, w); };
  g.textBaseline = 'alphabetic'; g.fillStyle = BG; g.fillRect(0, 0, Z.w, Z.h); g.drawImage(pic(pw, ph), px, py, pw, ph);
  // เส้นแบ่งใช้สีไฟของเครื่องนั้น
  const z = (s.mode === 'lap' && s.rgb.zones.laptop) || s.rgb.all, { a, b } = z, gr = tall ? g.createLinearGradient(0, 0, Z.w, 0) : g.createLinearGradient(0, 0, 0, Z.h); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; if (tall) g.fillRect(0, ph, Z.w, 6); else g.fillRect(pw, 0, 6, Z.h);
  const x = tall ? 56 : pw + 62, r = Z.w - 56, w = r - x, pts = score(s).toLocaleString('th-TH'), who = cleanBy(by);
  let y = tall ? ph + 78 : 112; g.font = `700 ${tall ? 56 : 60}px ${HEAD}`; const pwid = g.measureText(pts).width;
  if (tall) { fit(info.title, x, y, 700, 46, HEAD, INK, w - pwid - 48); text(pts, r, y + 4, `700 56px ${HEAD}`, INK, 0, 'right'); text('คะแนนสเปก', r, y + 38, `400 22px ${BODY}`, MUTE, 0, 'right'); if (who) text(`จัดโดย ${who}`, x, y + 40, `500 24px ${BODY}`, MUTE, w - pwid - 48); y += 72; }
  else { fit(info.title, x, y, 700, 50, HEAD, INK, w); if (who) text(`จัดโดย ${who}`, x, y + 44, `500 26px ${BODY}`, MUTE, w); y += who ? 134 : 98; text(pts, x, y, `700 60px ${HEAD}`, INK); text('คะแนนสเปก', x + pwid + 18, y, `400 24px ${BODY}`, MUTE); y += 40; }
  const end = Z.h - (tall ? 64 : 92), rows = rowsOf(list, tall ? 8 : 9), step = Math.min(tall ? 46 : 72, (end - y) / rows.length), kw = tall ? 150 : 132, fs = tall ? 25 : 26;
  rows.forEach(([k, v], i) => { const t = y + step * i; g.fillStyle = LINE; g.fillRect(x, Math.round(t), w, 1); const m = t + step / 2 + fs * 0.36; text(k, x, m, `400 ${fs - 2}px ${BODY}`, MUTE, kw - 12); fit(v, x + kw, m, 500, fs, BODY, INK, w - kw); });
  text(SITE, x, Z.h - (tall ? 26 : 44), `600 ${tall ? 24 : 27}px ${HEAD}`, INK); return c;
}
/* ภาพตัวอย่างของเว็บตอนแชร์ลิงก์ ขนาดตามที่ Facebook, LINE และ Discord ใช้ */
export function drawCover(pic) {
  const W = 1200, H = 630, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H; g.drawImage(pic(W, H, -230), 0, 0, W, H);
  const sh = g.createLinearGradient(0, 0, 640, 0); sh.addColorStop(0, 'rgba(8,9,12,.86)'); sh.addColorStop(0.55, 'rgba(8,9,12,.6)'); sh.addColorStop(1, 'rgba(8,9,12,0)'); g.fillStyle = sh; g.fillRect(0, 0, 640, H);
  g.fillStyle = INK; g.font = `700 76px ${HEAD}`; g.fillText('จัดคอม 3 มิติ', 60, 282); g.font = `500 33px ${BODY}`; ['เลือกได้ทุกชิ้น หมุนดูได้รอบตัว', 'แต่งไฟ RGB แล้วเอามาอวดกัน'].forEach((t, i) => g.fillText(t, 62, 350 + i * 50)); return c;
}
