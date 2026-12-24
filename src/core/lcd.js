import { canvas, tex } from './textures.js';
/* จอเล็กบนชุดน้ำ พัดลม และเคส ใช้ผ้าใบเดียววาดแปดเฟรมต่อวินาที */
export const LCD_MODES = [['temp', 'อุณหภูมิ'], ['clock', 'นาฬิกา'], ['orbit', 'วงโคจร'], ['eq', 'คลื่นเสียง'], ['text', 'ข้อความ'], ['image', 'รูปของฉัน']];
const [c, x] = canvas(384, 384);
export const lcdTexture = tex(c, { aniso: 4 });
const st = { mode: 'temp', text: 'GAME ON', a: '#00d5ff', b: '#ff2bd6', img: null, power: 1, last: 0 };
export const setLcd = (o) => { Object.assign(st, o); st.last = -1; };
export function tickLcd(t) {
  if (st.last >= 0 && t - st.last < 0.125) return;
  st.last = t;
  const S = 384, C = S / 2;
  x.globalAlpha = 1; x.fillStyle = '#040508'; x.fillRect(0, 0, S, S);
  if (st.power > 0.05) {
    x.globalAlpha = st.power; x.textAlign = 'center'; x.textBaseline = 'middle';
    const font = (w, p) => { x.font = `${w} ${p}px "Chakra Petch","IBM Plex Sans Thai",sans-serif`; };
    const arc = (r, a, b, col, w) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.arc(C, C, r, a, b); x.stroke(); };
    if (st.mode === 'temp') {
      const v = 46 + Math.sin(t * 0.31) * 6 + Math.sin(t * 1.7) * 1.5, f = v / 100;
      arc(160, 2.36, 7.07, '#1b2030', 16); arc(160, 2.36, 2.36 + 4.71 * f, st.a, 16);
      x.fillStyle = '#fff'; font(700, 130); x.fillText(v.toFixed(0) + '°', C + 10, C - 6);
      font(600, 30); x.fillStyle = st.a; x.fillText('CPU', C, 92); x.fillStyle = '#8f97a8'; font(500, 26); x.fillText(`${(1180 + Math.sin(t) * 40).toFixed(0)} RPM`, C, 288);
    } else if (st.mode === 'clock') {
      const d = new Date(); arc(166, -1.57, -1.57 + d.getSeconds() / 60 * 6.283 + 0.01, st.a, 10);
      x.fillStyle = '#fff'; font(700, 108); x.fillText(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`, C, C - 6);
      font(500, 30); x.fillStyle = st.b; x.fillText(d.toLocaleDateString('th-TH', { weekday: 'short', day: 'numeric', month: 'short' }), C, 272);
    } else if (st.mode === 'orbit') {
      for (let i = 0; i < 5; i++) { arc(46 + i * 28, 0, 6.29, '#1a2133', 2); const a = t * (1.6 - i * 0.24) + i * 1.9, r = 46 + i * 28; x.fillStyle = i % 2 ? st.a : st.b; x.beginPath(); x.arc(C + Math.cos(a) * r, C + Math.sin(a) * r, 7 + i * 1.6, 0, 7); x.fill(); }
      const g = x.createRadialGradient(C, C, 2, C, C, 34); g.addColorStop(0, '#fff'); g.addColorStop(0.5, st.a); g.addColorStop(1, 'transparent'); x.fillStyle = g; x.fillRect(C - 40, C - 40, 80, 80);
    } else if (st.mode === 'eq') {
      for (let i = 0; i < 15; i++) { const h = 24 + Math.abs(Math.sin(t * 2.4 + i * 0.9) * Math.sin(t * 1.3 + i * 0.37)) * 190; x.fillStyle = i % 2 ? st.a : st.b; x.fillRect(48 + i * 19.4, C - h / 2, 12, h); }
    } else if (st.mode === 'image' && st.img) {
      const k = Math.max(S / st.img.width, S / st.img.height); x.drawImage(st.img, C - st.img.width * k / 2, C - st.img.height * k / 2, st.img.width * k, st.img.height * k);
    } else {
      const s = st.mode === 'image' ? 'เลือกรูป' : st.text || ' '; let p = 120; font(700, p); while (x.measureText(s).width > 310 && p > 24) font(700, p -= 6);
      x.fillStyle = '#fff'; x.fillText(s, C, C); x.fillStyle = st.a; x.fillRect(C - 60, C + p * 0.62, 120, 6);
    }
  }
  x.globalAlpha = 1;
  lcdTexture.needsUpdate = true;
}
