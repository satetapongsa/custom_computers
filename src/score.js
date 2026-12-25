import { CPUS, GPU_CHIPS, RAM_KITS, CASES, GPU_CARDS, LAPTOPS, LAP_CPUS, LAP_GPUS, APPLE_CHIPS, CASE_COLORS, KEYBOARDS, ssdRank, byId } from './data/index.js';
/* คะแนนสเปกโดยประมาณ ใช้เรียงอันดับเล่นๆ ไม่ใช่ผลทดสอบจริง เทียบให้โน้ตบุ๊ก RTX 5090 เท่ากับ 100 */
const GPU = { 'rtx-5090': 240, 'rtx-5080': 160, 'rtx-5070-ti': 138, 'rtx-5070': 108, 'rtx-5060-ti': 80, 'rtx-5060': 68, 'rtx-5050': 48, 'rtx-4090': 190, 'rtx-4080-super': 142, 'rtx-4080': 140, 'rtx-4070-ti-super': 122, 'rtx-4070-ti': 112, 'rtx-4070-super': 104, 'rtx-4070': 90, 'rtx-4060-ti': 70, 'rtx-4060': 57, 'rtx-3090-ti': 112, 'rtx-3090': 101, 'rtx-3080-ti': 99, 'rtx-3080': 90, 'rtx-3070-ti': 72, 'rtx-3070': 67, 'rtx-3060-ti': 59, 'rtx-3060': 45, 'rtx-3050': 32, 'rtx-2080-ti': 66, 'rtx-2080-super': 56, 'rtx-2080': 53, 'rtx-2070-super': 49, 'rtx-2070': 43, 'rtx-2060-super': 42, 'rtx-2060': 36, 'gtx-1660-ti': 30, 'gtx-1660-super': 30, 'gtx-1650': 17, 'gtx-1080-ti': 50, 'gtx-1080': 38, 'gtx-1070': 31, 'gtx-1060': 22, 'rx-9070-xt': 134, 'rx-9070': 117, 'rx-9070-gre': 100, 'rx-9060-xt': 78, 'rx-7900-xtx': 143, 'rx-7900-xt': 121, 'rx-7900-gre': 101, 'rx-7800-xt': 94, 'rx-7700-xt': 80, 'rx-7600-xt': 58, 'rx-7600': 54, 'rx-6950-xt': 102, 'rx-6900-xt': 94, 'rx-6800-xt': 89, 'rx-6800': 78, 'rx-6750-xt': 66, 'rx-6700-xt': 61, 'rx-6650-xt': 49, 'rx-6600-xt': 47, 'rx-6600': 41, 'rx-5700-xt': 45, 'rx-580': 21, 'arc-b580': 60, 'arc-b570': 51, 'arc-a770': 50, 'arc-a750': 45, 'arc-a380': 16 };
const GEN = { AM5: 1.15, LGA1851: 1, LGA1700: 0.92, AM4: 0.88, LGA1200: 0.78 };
function cpuPt(c) { const [n, g] = [/(\d+) คอร์/, /([\d.]+) GHz/].map((r) => +(c.spec.match(r)?.[1] || 6)); return 5 * n ** 0.45 * g * (GEN[c.socket] || 0.9) * (c.name.includes('X3D') ? 1.2 : 1); }
export function score(s) {
  let g, c, ram, ssd; if (s.mode === 'lap') { const m = byId(LAPTOPS, s.lap.id), a = m.apple && byId(APPLE_CHIPS, s.lap.cpu); g = a ? a.pt * 0.75 : byId(LAP_GPUS, s.lap.gpu).pt; c = a ? a.pt : byId(LAP_CPUS, s.lap.cpu).pt; ram = s.lap.ram; ssd = s.lap.ssd; }
  else { g = GPU[s.gpu.chip] || 30; c = cpuPt(byId(CPUS, s.cpu.id)); ram = byId(RAM_KITS, s.ram.kit).gb; ssd = s.ssd.size; }
  return Math.round(g * 60 + c * 30 + Math.log2(Math.max(4, ram)) * 60 + Math.max(0, ssdRank(ssd)) * 40);
}
const gb = (v) => (v >= 1024 ? `${v / 1024} TB` : `${v} GB`);
/* ข้อความย่อของชุดหนึ่ง ใช้ในตารางอันดับ */
export function card(s) {
  const kb = s.kb.on ? byId(KEYBOARDS, s.kb.id) : null, k = kb ? `${kb.brand} ${kb.name}` : '';
  if (s.mode === 'lap') { const m = byId(LAPTOPS, s.lap.id), a = m.apple && byId(APPLE_CHIPS, s.lap.cpu), body = m.colors[s.lap.color]?.[1] || '#17181b', z = s.rgb.zones.laptop; return { title: `${m.brand} ${m.name}`, lines: [a ? a.name : `${byId(LAP_CPUS, s.lap.cpu).name} · ${byId(LAP_GPUS, s.lap.gpu).name.replace(' Laptop', '')}`, `${gb(s.lap.ram)} · ${s.lap.ssd}`], sw: [s.lap.lid || body, s.lap.deck || body, m.white && !z ? '#ffffff' : (z || s.rgb.all).a] }; }
  const c = byId(CASES, s.case.id), g = byId(GPU_CHIPS, s.gpu.chip), cd = byId(GPU_CARDS, s.gpu.card), hx = s.case.color === 'custom' ? s.case.hex : byId(CASE_COLORS, s.case.color).hex; return { title: `${c.brand} ${c.name}`, lines: [`${byId(CPUS, s.cpu.id).name} · ${g.chip || g.name}${cd ? ` ${cd.brand}` : ''}`, `${gb(byId(RAM_KITS, s.ram.kit).gb)} · ${s.ssd.size}${k ? ` · ${k}` : ''}`], sw: [hx, s.rgb.all.a, s.rgb.all.b] };
}
