import { CPUS, GPU_CHIPS, BOARDS, RAMS, RAM_KITS, SSDS, MONITORS, MICE, LAPTOPS, LAP_CPUS, LAP_GPUS, APPLE_CHIPS, byId } from '../data/index.js';
import { kbSpec } from '../parts/kb-layout.js';

const gbOf = (t) => { const m = /([\d.]+)\s*(TB|GB)/i.exec(t) || [0, 1, 'TB']; return m[1] * (/tb/i.test(m[2]) ? 1000 : 1); };
export const cap = (gb) => (gb >= 1000 ? `${+(gb / 1000).toFixed(2)} TB` : `${gb < 10 ? +gb.toFixed(1) : Math.round(gb)} GB`);
const BASE = 62.4;
/* สเปกของเครื่องที่กำลังจัด ในรูปที่หน้าจอ Windows ใช้ */
export function osSpec(s) {
  const lap = s.mode === 'lap'; let o;
  if (lap) {
    const q = s.lap, m = byId(LAPTOPS, q.id), mac = !!m.apple, chipset = byId(mac ? APPLE_CHIPS : LAP_CPUS, q.cpu), gpu = byId(LAP_GPUS, q.gpu);
    o = { name: `${m.brand} ${m.name}`, cpu: { name: `${chipset.brand} ${chipset.name}`, cores: chipset.cores, threads: 0, boost: 0 }, gpu: { name: mac ? `${chipset.brand} ${chipset.name} GPU ${chipset.gpu} คอร์` : gpu.igp ? `${chipset.brand} Graphics` : `NVIDIA GeForce ${gpu.name}`, vram: mac || gpu.igp ? 0 : gbOf(gpu.vram), mem: mac || gpu.igp ? '' : gpu.vram }, ram: { gb: q.ram, text: 'หน่วยความจำของโน้ตบุ๊ก', sticks: 0 }, ssd: { name: 'NVMe SSD', gb: gbOf(q.ssd) }, board: `${m.brand} ${m.name}`, screen: { name: 'จอโน้ตบุ๊ก', res: m.res, hz: m.hz, size: m.size, panel: m.panel } };
  } else {
    const c = byId(CPUS, s.cpu.id), g = byId(GPU_CHIPS, s.gpu.chip), b = byId(BOARDS, s.board.id), r = byId(RAMS, s.ram.id), k = RAM_KITS.find((x) => x.id === s.ram.kit), d = byId(SSDS, s.ssd.id), m = byId(MONITORS, s.setup.monitor);
    o = { name: `${b.brand} ${b.name}`, cpu: { name: `${c.brand} ${c.name}`, cores: c.cores, threads: c.threads, boost: c.boost }, gpu: { name: `${g.vendor} ${g.name}`, vram: gbOf(g.vram), mem: g.vram }, ram: { gb: k.gb, text: `${r.brand} ${r.name} ${r.ddr} ${s.ram.speed} MT/s`, sticks: k.n }, ssd: { name: `${d.brand} ${d.name}`, gb: gbOf(s.ssd.size) }, board: `${b.brand} ${b.name}`, screen: { name: `${m.brand} ${m.name}`, res: /\d+×\d+/.exec(m.spec)?.[0] || '', hz: m.hz, size: m.size, panel: m.panel } };
  }
  const ms = byId(MICE, s.setup.mouse), kb = s.kb.on ? kbSpec(s) : null; o.lap = lap; o.ssd.used = Math.min(BASE, o.ssd.gb * 0.4); o.mouse = `${ms.brand} ${ms.name}`; o.keyboard = kb ? `${kb.k.brand} ${kb.k.name}` : lap ? 'แป้นพิมพ์ในตัวเครื่อง' : 'ไม่ได้ต่อคีย์บอร์ด'; return o;
}
