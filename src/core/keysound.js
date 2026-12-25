/* เสียงคีย์บอร์ดมีสองแบบ: เสียงอัดจากสวิตช์จริง และเสียงสังเคราะห์สดในเบราว์เซอร์
   เสียงสังเคราะห์: หนึ่งครั้งที่กด = เสียงก้านขูด/คลิก + เสียงกระแทกก้น + เสียงสะท้อนของตัวเคส และอีกชุดตอนปล่อย */
const T = Math.PI * 2;
/* m โหมดสั่น [ความถี่, วินาทีที่จาง, ความดัง], n เสียงซ่า [ตัดต่ำ, ตัดสูง, วินาที, ความดัง], at เวลาหน่วง, soft ความนุ่มหัวเสียง */
export const VOICE = {
  thock: { down: [{ m: [[142, 0.05, 0.75], [228, 0.04, 1], [385, 0.026, 0.62], [640, 0.014, 0.3], [1180, 0.007, 0.13]], n: [90, 1500, 0.009, 0.5], soft: 0.0011, at: 0.003 }, { n: [700, 2600, 0.004, 0.07], at: 0 }], up: [{ m: [[330, 0.022, 0.5], [610, 0.014, 0.42], [1350, 0.008, 0.16]], n: [300, 2600, 0.006, 0.22], soft: 0.0007, at: 0 }] },
  creamy: { down: [{ m: [[205, 0.036, 0.5], [340, 0.034, 0.9], [560, 0.024, 0.75], [930, 0.014, 0.36], [1620, 0.007, 0.14]], n: [140, 2100, 0.008, 0.32], soft: 0.0014, at: 0.003 }], up: [{ m: [[470, 0.02, 0.42], [860, 0.013, 0.4], [1700, 0.007, 0.13]], n: [400, 3000, 0.005, 0.14], soft: 0.001, at: 0 }] },
  marble: { down: [{ m: [[430, 0.03, 0.5], [760, 0.03, 0.95], [1240, 0.022, 0.72], [2050, 0.013, 0.36], [3300, 0.007, 0.15]], n: [500, 4200, 0.005, 0.24], soft: 0.0006, at: 0.002 }], up: [{ m: [[980, 0.018, 0.5], [1650, 0.012, 0.4], [2900, 0.007, 0.18]], n: [800, 5000, 0.004, 0.14], soft: 0.0004, at: 0 }] },
  clack: { down: [{ m: [[260, 0.026, 0.55], [520, 0.02, 0.62], [1320, 0.013, 0.66], [2450, 0.009, 0.42], [3900, 0.005, 0.24]], n: [900, 7500, 0.006, 0.5], soft: 0.0002, at: 0.003 }, { n: [2500, 8000, 0.003, 0.08], at: 0 }], up: [{ m: [[900, 0.012, 0.4], [2100, 0.009, 0.4], [3700, 0.006, 0.26]], n: [1200, 8000, 0.005, 0.32], soft: 0.0002, at: 0 }] },
  click: { down: [{ m: [[2850, 0.006, 0.75], [4300, 0.005, 0.7], [6100, 0.003, 0.34]], n: [2600, 10000, 0.0026, 0.65], soft: 0.0001, at: 0 }, { m: [[270, 0.022, 0.5], [620, 0.016, 0.5], [1500, 0.01, 0.4], [2700, 0.007, 0.22]], n: [700, 6000, 0.006, 0.34], soft: 0.0003, at: 0.013 }], up: [{ m: [[2500, 0.005, 0.5], [3900, 0.004, 0.44]], n: [2400, 9500, 0.0024, 0.42], soft: 0.0001, at: 0 }, { m: [[950, 0.01, 0.28], [2000, 0.008, 0.24]], n: [900, 6000, 0.005, 0.18], at: 0.011 }] },
  topre: { down: [{ m: [[118, 0.042, 0.8], [196, 0.036, 1], [330, 0.02, 0.5], [560, 0.011, 0.18]], n: [70, 900, 0.013, 0.6], soft: 0.0026, at: 0.002 }], up: [{ m: [[410, 0.016, 0.5], [780, 0.012, 0.42], [1500, 0.007, 0.14]], n: [300, 2200, 0.007, 0.26], soft: 0.0011, at: 0 }] },
  spring: { down: [{ m: [[1180, 0.11, 0.1], [1930, 0.13, 0.09], [2740, 0.1, 0.07], [3300, 0.008, 0.6], [4800, 0.005, 0.5]], n: [1800, 9000, 0.004, 0.8], soft: 0.0001, at: 0 }, { m: [[210, 0.034, 0.7], [440, 0.026, 0.5], [980, 0.014, 0.36]], n: [300, 4000, 0.009, 0.42], at: 0.009 }], up: [{ m: [[1400, 0.09, 0.08], [2300, 0.08, 0.06], [2900, 0.006, 0.4]], n: [1500, 8000, 0.005, 0.5], at: 0 }, { m: [[520, 0.014, 0.3]], n: [500, 3600, 0.006, 0.2], at: 0.012 }] },
  typewriter: { down: [{ n: [500, 3500, 0.005, 0.18], at: 0 }, { m: [[180, 0.04, 0.6], [820, 0.02, 0.5], [1760, 0.024, 0.45], [3150, 0.02, 0.32], [5200, 0.012, 0.22]], n: [800, 9500, 0.011, 0.95], soft: 0.0001, at: 0.014 }], up: [{ m: [[640, 0.016, 0.26], [1500, 0.012, 0.2], [2700, 0.01, 0.14]], n: [700, 6000, 0.007, 0.26], at: 0 }] },
  bubble: { down: [{ pop: [330, 980, 0.05, 1], n: [300, 1800, 0.003, 0.1], at: 0 }], up: [{ pop: [760, 1250, 0.028, 0.32], at: 0 }] },
  silent: { down: [{ m: [[128, 0.03, 0.5], [215, 0.024, 0.55], [390, 0.012, 0.18]], n: [70, 750, 0.012, 0.34], soft: 0.004, at: 0.002 }], up: [{ m: [[260, 0.014, 0.18]], n: [120, 900, 0.009, 0.14], soft: 0.003, at: 0 }], gain: 0.42 },
  chip: { down: [{ sq: [660, 0.075, 0.42], at: 0 }], up: [{ sq: [990, 0.022, 0.12], at: 0 }], pure: true },
};
/* เสียงอัดจริง: โฟลเดอร์ใน public/sounds และเสียงสังเคราะห์ที่ใช้แทนเมื่อโหลดไม่ได้ (ที่มาและสัญญาอยู่ใน LICENSE.txt ของโฟลเดอร์นั้น) */
export const REC = { mxblue: 'click', mxbrown: 'clack', mxblack: 'thock', cream: 'creamy', holypanda: 'thock', alpaca: 'creamy', blackink: 'thock', redink: 'creamy', turquoise: 'creamy', boxnavy: 'click', bluealps: 'click', topre: 'topre', buckling: 'spring' };
/* สวิตช์ที่มีเสียงอัดของตัวเองหรือของตระกูลเดียวกัน */
export const REC_OF = { 'cherry-mx2a-blue': 'mxblue', 'cherry-mx2a-brown': 'mxbrown', 'gx-brown': 'mxbrown', 'cherry-mx2a-black': 'mxblack', 'nk-cream': 'cream', 'holy-panda': 'holypanda', 'gateron-ink-v2': 'blackink', 'kailh-box-jade': 'boxnavy', 'alps-blue': 'bluealps', 'topre-45': 'topre', buckling: 'buckling' };
const PLATE = { alu: [1.03, 1.05], brass: [1.09, 1.35], pc: [0.92, 0.86], fr4: [0.98, 0.95], pom: [0.89, 0.92] }, BODY = { alu: [0.97, 1.12], pla: [1.03, 0.86], acr: [1.07, 1.02] }, CAP = { sa: 0.88, mda: 0.94, osa: 0.96, cherry: 1, oem: 1.03, xda: 1.05, low: 1.17 };
/* เสียงโน้ตบุ๊ก: ใช้เสียงอัดของสวิตช์จริง ตัดเสียงแหลม ย่อหางเสียง และเร่งความถี่ขึ้นให้เหมือนแป้นเตี้ยในตัวเครื่องบาง
   lp ความถี่ที่ตัดแหลม, hold กับ fall เวลาคงเสียงและเวลาจาง (วินาที), gain ความดังเทียบคีย์บอร์ดปกติ */
export const LAP = { lapmech: { rec: 'mxbrown', kind: 'clack', tone: 1.75, soft: { lp: 5200, hold: 0.03, fall: 0.014, gain: 0.52 } }, lapsoft: { rec: 'redink', kind: 'creamy', tone: 1.6, soft: { lp: 3000, hold: 0.028, fall: 0.016, gain: 0.62 } }, lapcream: { rec: 'cream', kind: 'creamy', tone: 1.5, soft: { lp: 3600, hold: 0.034, fall: 0.018, gain: 0.62 } }, laptick: { rec: 'mxblue', kind: 'click', tone: 1.45, soft: { lp: 6200, hold: 0.026, fall: 0.012, gain: 0.5 } } };
/* แป้นของโน้ตบุ๊ก: รุ่นไฟ RGB ได้เสียงสวิตช์เตี้ย รุ่นไฟขาวและ MacBook ได้เสียงนุ่ม */
export function lapVoice(m, sound) { const id = sound === 'auto' ? (m.apple || m.white ? 'lapsoft' : 'lapmech') : sound; return LAP[id] ? { ...LAP[id], ring: 0.8 } : { kind: REC[id] || id, rec: REC[id] ? id : '', tone: 1.15, ring: 0.85 }; }
/* รวมวัสดุทั้งหมดเป็นลักษณะเสียงเดียว เปลี่ยนชิ้นไหนเสียงเปลี่ยนตาม */
export function voiceOf(sp, sound) { if (LAP[sound]) return { ...LAP[sound], ring: 0.8 }; const auto = sound === 'auto', rec = auto ? REC_OF[sp.sw.id] : REC[sound] ? sound : '', kind = rec ? REC[rec] : auto ? sp.sw.snd : sound, p = PLATE[sp.plate.id], b = BODY[sp.mat]; return { kind, rec: rec || '', tone: (auto ? sp.sw.tone : 1) * p[0] * b[0] * CAP[sp.profile], ring: p[1] * b[1] * (sp.k.led ? 1 : 0.96) }; }

/* คำนวณคลื่นเสียงหนึ่งครั้ง คืนอาร์เรย์ตัวอย่างที่ปรับระดับแล้ว */
export function render(parts, { rate, tone = 1, ring = 1, size = 0, rnd = Math.random, len = 0.24 }) {
  const N = Math.floor(rate * len), out = new Float32Array(N), big = [1, 0.84, 0.64][size], long = [1, 1.15, 1.5][size];
  for (const p of parts) {
    const s0 = Math.floor((p.at || 0) * (1 + size * 0.15) * rate), soft = Math.max(1, (p.soft || 0.0002) * rate);
    for (const [f, d, a] of p.m || []) { const w = T * f * tone * big * (1 + (rnd() - 0.5) * 0.035) / rate, k = Math.exp(-1 / (d * ring * long * rate)), am = a * (0.85 + rnd() * 0.3), ph = rnd() * 0.5; let e = am; for (let i = 0; i + s0 < N && e > 1e-4; i++) { out[i + s0] += Math.sin(w * i + ph) * e * Math.min(1, i / soft); e *= k; } }
    if (p.n) { const [lo, hi, d, a] = p.n, k = Math.exp(-1 / (d * long * rate)), al = 1 - Math.exp(-T * Math.min(hi * tone, rate * 0.45) / rate), ah = 1 - Math.exp(-T * lo * tone / rate); let e = a * 1.5, l1 = 0, l2 = 0, h1 = 0; for (let i = 0; i + s0 < N && e > 1e-4; i++) { l1 += al * (rnd() * 2 - 1 - l1); l2 += al * (l1 - l2); h1 += ah * (l2 - h1); out[i + s0] += (l2 - h1) * e * Math.min(1, i / soft); e *= k; } }
    if (p.pop) { const [f0, f1, d, a] = p.pop; let ph = 0; for (let i = 0; i + s0 < N; i++) { const t = i / rate; if (t > d * 3) break; ph += T * (f0 + (f1 - f0) * Math.min(1, t / d)) * tone * big / rate; out[i + s0] += Math.sin(ph) * a * Math.min(1, t / 0.002) * Math.exp(-t / d * 1.9); } }
    if (p.sq) { const [f, d, a] = p.sq; let ph = 0; for (let i = 0; i + s0 < N; i++) { const t = i / rate; ph += f * big / rate; let v = 0; for (let q = 1; q < 14 && f * q < rate * 0.45; q += 2) v += Math.sin(T * ph * q) / q; out[i + s0] += v * a * Math.exp(-t / d) * Math.min(1, t / 0.001); } }
  }
  // ปุ่มยาวมีเหล็กกันเอียงสั่นตามเบาๆ
  if (size === 2) { const s1 = Math.floor(0.011 * rate); for (let i = 0; i < 0.02 * rate; i++) out[s1 + i] += (rnd() * 2 - 1) * 0.05 * Math.exp(-i / (0.004 * rate)); }
  const fade = Math.floor(0.012 * rate); let pk = 0; for (let i = 0; i < N; i++) { if (i > N - fade) out[i] *= (N - i) / fade; pk = Math.max(pk, Math.abs(out[i])); } return { out, pk };
}

const VAR = 5, NAMES = ['d-0', 'd-1', 'd-2', 'd-3', 'd-4', 'd-backspace', 'd-enter', 'd-space', 'u-any', 'u-backspace', 'u-enter', 'u-space'];
/* ตัดความเงียบหัวไฟล์ออก เสียงจะได้มาพร้อมปลายนิ้ว คืนตัวอย่างกับยอดคลื่น */
export function trim(d, rate) { let pk = 0; for (const v of d) pk = Math.max(pk, Math.abs(v)); let a = 0; while (a < d.length && Math.abs(d[a]) < pk * 0.06) a++; a = Math.max(0, a - Math.round(rate * 0.0008)); return { out: d.slice(a), pk }; }
export class KeySound {
  constructor() { this.key = ''; this.vol = 0.7; this.bank = null; this.last = -1; }
  /* เบราว์เซอร์ให้เริ่มเสียงได้หลังผู้ใช้กดเท่านั้น */
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC({ latencyHint: 'interactive' }), rate = c.sampleRate; this.gain = c.createGain(); const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 5; lim.attack.value = 0.002; lim.release.value = 0.09; this.in = c.createGain(); this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.Q.value = 0.5; this.lp.frequency.value = 20000; this.in.connect(this.lp); this.lp.connect(lim);
    // ห้องเล็กบุผ้า สะท้อนสั้นๆ ให้เสียงมีมิติ
    const n = Math.floor(rate * 0.26), ir = c.createBuffer(2, n, rate); for (let q = 0; q < 2; q++) { const d = ir.getChannelData(q); let l = 0; for (let i = 0; i < n; i++) { const t = i / rate; l += 0.42 * ((Math.random() * 2 - 1) - l); d[i] = t < 0.004 ? 0 : l * Math.exp(-t / 0.05); } } const rv = c.createConvolver(), wet = c.createGain(); rv.buffer = ir; wet.gain.value = 0.24; this.lp.connect(rv); rv.connect(wet); wet.connect(lim); lim.connect(this.gain); this.gain.connect(c.destination); this.setVol(this.vol); if (this.v) this.make();
  }
  setVol(v) { this.vol = v; if (this.gain) this.gain.gain.setTargetAtTime(v * v * 1.7, this.ctx.currentTime, 0.02); }
  setVoice(v) { const k = JSON.stringify(v); if (k === this.key) return; this.key = k; this.v = v; if (this.ctx) this.make(); }
  /* คำนวณทีละเสียงแล้วคืนจังหวะให้ภาพ จะได้ไม่กระตุก */
  async make() {
    const job = this.job = {}, made = this.key, { kind, tone, ring, rec, soft = null } = this.v, ease = () => { this.soft = soft; this.lp.frequency.value = soft?.lp || 20000; };
    if (rec) { const set = await this.fetch(rec).catch(() => null); if (this.job !== job) return; if (set) { this.rec = set; this.recTone = 1 + (tone - 1) * 0.35; ease(); this.bell = null; this.kind = kind; this.made = made; this.bank = this.bank || {}; const w = this.wait; this.wait = null; w?.(); return; } }
    const V = VOICE[kind], rate = this.ctx.sampleRate, buf = ({ out }, k) => { const b = this.ctx.createBuffer(1, out.length, rate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = out[i] * k; return b; }, bank = { down: [], up: [] }, many = async (p, o) => { const l = []; for (let i = 0; i < VAR; i++) { l.push(render(p, { rate, tone, ring, ...o })); await new Promise((r) => setTimeout(r, 0)); } return l; };
    for (const size of [0, 1, 2]) { const D = await many(V.down, { size }), P = await many(V.up, { size, len: 0.14 }); if (this.job !== job) return; const pk = D.reduce((a, x) => a + x.pk, 0) / VAR, k = 0.62 * (V.gain || 1) * (size ? 1.12 : 1) / pk; bank.down.push(D.map((x) => buf(x, k))); bank.up.push(P.map((x) => buf(x, k * 0.8))); }
    this.bell = kind === 'typewriter' ? buf(render([{ m: [[2093, 0.5, 0.5], [4200, 0.32, 0.22], [5640, 0.2, 0.12]], n: [2000, 9000, 0.004, 0.2] }], { rate, len: 1.3 }), 0.22) : null; this.bank = bank; this.rec = null; ease(); this.kind = kind; this.made = made; const w = this.wait; this.wait = null; w?.();
  }
  /* โหลดเสียงอัดเฉพาะชุดที่เลือก แล้วปรับให้ทุกชุดดังใกล้กัน */
  async fetch(id) {
    const have = (this.packs ||= new Map()).get(id); if (have) return have; const rate = this.ctx.sampleRate, got = {};
    await Promise.all(NAMES.map(async (n) => { if (id === 'mxblue' && !/^(d-\d|u-any)$/.test(n)) return; const r = await fetch(`${import.meta.env.BASE_URL}sounds/${id}/${n}.wav`); if (!r.ok) throw new Error('sound'); const b = await this.ctx.decodeAudioData(await r.arrayBuffer()); got[n] = trim(b.getChannelData(0), rate); }));
    const mean = [0, 1, 2, 3, 4].reduce((a, i) => a + got[`d-${i}`].pk, 0) / 5, set = {};
    for (const n in got) { const { out, pk } = got[n], k = Math.min(0.62 / mean, 0.8 / pk), b = this.ctx.createBuffer(1, out.length, rate), d = b.getChannelData(0), f = Math.min(out.length, Math.round(rate * 0.006)); for (let i = 0; i < d.length; i++) d[i] = out[i] * k * Math.min(1, (d.length - i) / f); set[n] = b; }
    this.packs.set(id, set); return set;
  }
  /* เลือกไฟล์ตามปุ่มจริง ปุ่มทั่วไปแยกตามแถว */
  take(down, key) { const p = down ? 'd-' : 'u-', c = key.code, sp = c === 'Space' ? 'space' : c === 'Backspace' ? 'backspace' : /Enter/.test(c) ? 'enter' : ''; return (sp && this.rec[p + sp]) || (down ? this.rec[`d-${Math.min(4, Math.max(0, key.row - 1))}`] : this.rec['u-any']); }
  /* เล่นตัวอย่างสั้นๆ หลังเปลี่ยนเสียง */
  demo(keys) { this.start(); if (!this.ctx) return; const go = () => { clearTimeout(this.dt); const step = (i) => { if (i >= keys.length) return; this.play(true, keys[i], 0.2 + i * 0.12); setTimeout(() => this.play(false, keys[i], 0.2 + i * 0.12), 62); this.dt = setTimeout(() => step(i + 1), 105 + (i % 3) * 28); }; step(0); }; const run = () => (this.ctx.state === 'running' ? go() : this.ctx.resume().then(go)); if (this.bank && this.made === this.key) run(); else this.wait = run; }
  /* key มี w ความกว้าง x ตำแหน่งแนวนอน 0..1 */
  play(down, key, x = 0.5) {
    if (!this.bank || this.ctx.state !== 'running') return; const c = this.ctx, size = key.w >= 6 ? 2 : key.w >= 1.75 || key.h > 1 ? 1 : 0, rec = this.rec, L = rec ? null : this.bank[down ? 'down' : 'up'][size]; let i = Math.random() * VAR | 0; if (i === this.last) i = (i + 1) % VAR; this.last = i;
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner?.(); s.buffer = rec ? this.take(down, key) : L[i]; const id = ((key.x * 7.3 + key.y * 3.1) % 1) - 0.5; s.playbackRate.value = rec ? this.recTone * (1 + id * 0.08 + (Math.random() - 0.5) * 0.04) : VOICE[this.kind].pure ? 2 ** ([0, 2, 4, 7, 9][(key.x | 0) % 5] / 12 + (4 - key.row) / 3) * 0.8 : 1 + id * 0.07 + (Math.random() - 0.5) * 0.025; const v = (0.88 + Math.random() * 0.2) * (this.soft?.gain || 1); g.gain.value = v; if (this.soft) { const t = c.currentTime; g.gain.setValueAtTime(v, t); g.gain.setTargetAtTime(0, t + this.soft.hold, this.soft.fall); } s.connect(g); if (p) { p.pan.value = (x - 0.5) * 0.7; g.connect(p); p.connect(this.in); } else g.connect(this.in); s.start();
    if (down && this.bell && /Enter/.test(key.code)) { const b = c.createBufferSource(); b.buffer = this.bell; b.connect(this.in); b.start(c.currentTime + 0.05); }
  }
}
