import { CPUS, GPU_CHIPS, BOARDS, RAMS, RAM_KITS, COOLERS, FANS, PSUS, SSDS, SSD_SIZES, CASES, CASE_COLORS, byId, cardsFor, GPU_CARDS, MONITORS, MICE, PADS, PAD_SIZES, PAD_ARTS, DESKS, TOPS, SCREENS, KEYBOARDS, KEYCAPS, SWITCHES, PLATES, LAYOUTS, PROFILES, LEGENDS, SOUNDS, layoutKeys, LAPTOPS, LAP_CPUS, LAP_GPUS, APPLE_CHIPS, MACS, lapSsds, macSsds } from './data/index.js';
import { radFits } from './parts/layout.js';
import { deskNeed, kbNeed, benchNeed } from './parts/setup-layout.js';

export const DEFAULTS = {
  mode: 'pc',
  /* โน้ตบุ๊ก ค่าว่างหมายถึงใช้ของเดิมของรุ่น cpu เก็บได้ทั้งซีพียูและชิป Apple */
  lap: { id: 'asus-rog-strix-scar-18-2026', cpu: 'core-ultra-9-290hx-plus', gpu: 'rtx-5090-laptop', ram: 64, ssd: '2TB', color: 0, lid: '', deck: '', base: '', key: '', leg: '', pad: '', finish: '', skin: 'none', skinHex: '#c0202c', angle: 110, stand: 'none', logo: true, bar: true, legend: 'th', sound: 'auto' },
  mac: { id: 'mac-studio', chip: 'm5-max-40', ram: 64, ssd: '1TB', color: 0, hex: '', display: 'apple-studio-display-xdr', dispHex: '', spot: 'right' },
  case: { id: 'lian-li-o11-dynamic-evo-rgb', color: 'black', hex: '#3a2a6b' },
  cpu: { id: 'ryzen-7-9800x3d' }, board: { id: 'asus-rog-crosshair-x870e-hero' },
  ram: { id: 'g-skill-trident-z5-rgb', kit: '4x16', speed: 6000 },
  gpu: { chip: 'rtx-5090', card: 'asus-rog-astral-oc', mount: 'horizontal', support: true },
  cooler: { id: 'nzxt-kraken-elite-rgb', size: 360, spot: 'top', color: 'black', coolant: '#18c8ff', lcd: 'temp', text: 'GAME ON' },
  fans: { id: 'lian-li-uni-fan-sl-infinity', color: 'black', rpm: 1200, at: { top: true, side: true, front: true, bottom: true, rear: true } },
  psu: { id: 'asus-rog-thor-titanium-iii', watt: 1200 }, ssd: { id: 'samsung-990-pro', size: '2TB' },
  cables: { type: 'sleeved', a: '#1b1c20', b: '#7d828c', pattern: 'mix' },
  rgb: { all: { mode: 'wave', a: '#00d5ff', b: '#ff2bd6', speed: 1, bright: 1, on: true }, zones: {} },
  /* ชุดโต๊ะคอม ค่าว่างหมายถึงใช้สีเดิมของรุ่นนั้น */
  setup: { on: true, spot: 'right', monitor: 'asus-rog-swift-oled-pg27ucdm', count: 1, stand: 'stock', monColor: '', screen: 'valley', mouse: 'logitech-g-pro-x-superlight-2', mouseColor: '', pad: 'razer-gigantus-v2', padSize: 'l', padArt: '', padA: '', padB: '', desk: 'any-walnut-frame', deskW: 1600, top: '', topHex: '#3a4a5e', legs: '', bar: false, halo: false, grip: '' },
  /* คีย์บอร์ด ค่าว่างหมายถึงใช้ของเดิมที่มากับรุ่น */
  kb: { on: true, id: 'keychron-q1-pro', layout: '', caps: '', profile: '', a: '', m: '', c: '', leg: '', legend: 'th', shine: '', sw: '', plate: '', body: '', accent: '', wire: '', wireHex: '', rest: 'none', react: 'ripple', sound: 'auto', vol: 0.7, paint: {} },
  /* สีที่ผู้ใช้แต่งเองรายชิ้น มีเฉพาะชิ้นที่แต่ง */
  tint: {},
  scene: { id: 'galaxy', color: '#2a3550', expo: 1, bloom: 0.55 },
  view: { quality: 'auto', fps: 120, angle: 0 },
};
export const ZONE_IDS = ['fans', 'cooler', 'ram', 'gpu', 'board', 'case', 'cables', 'psu', 'keyboard', 'laptop', 'lapbar', 'desk', 'room'];
export const MODES3 = [['pc', 'คอมประกอบ'], ['lap', 'โน้ตบุ๊ก'], ['mac', 'Mac']];
export const FINISHES = [['', 'เดิม'], ['matte', 'ด้าน'], ['metal', 'โลหะ'], ['gloss', 'เงา'], ['carbon', 'คาร์บอน']], SKINS = [['none', 'ไม่มีลาย'], ['stripe', 'แถบเฉียง'], ['topo', 'ชั้นความสูง'], ['wave', 'คลื่น'], ['grid', 'ตาราง'], ['brush', 'พู่กัน'], ['sakura', 'ซากุระ']], STANDS = [['none', 'วางโต๊ะ'], ['riser', 'ขาตั้ง'], ['cool', 'แท่นพัดลม']];
export const TINTS = ['board', 'ram', 'gpu', 'cooler', 'fans', 'psu', 'ssd'];
export const MODE_IDS = ['wave', 'spin', 'cycle', 'candy', 'static', 'breath', 'heart', 'stars', 'flow', 'split', 'meteor', 'scan', 'ripple', 'fire', 'ocean', 'aurora'];
export const SCENE_IDS = ['galaxy', 'desk', 'bedroom', 'cyber', 'studio', 'white', 'synth', 'aurora', 'color', 'photo'];

const clone = (o) => JSON.parse(JSON.stringify(o));
const obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
const pick = (v, list, d) => (list.includes(v) ? v : d);
const hex = (v, d) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : d);
const num = (v, a, b, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
const bool = (v, d) => (typeof v === 'boolean' ? v : d);
const hex0 = (v) => (v === '' ? '' : hex(v, ''));
const ids = (l) => l.map((x) => x.id), first = (l) => l.map((x) => x[0]);
export const REACTS = [['ripple', 'คลื่นกระจาย'], ['glow', 'สว่างใต้นิ้ว'], ['none', 'ไม่ต้อง']], RESTS = [['none', 'ไม่มี'], ['wood', 'ไม้'], ['soft', 'หนังนุ่ม'], ['resin', 'เรซิน']], WIRES = [['coil', 'สายขด'], ['straight', 'สายตรง'], ['none', 'ไร้สาย']], SHINES = [['none', 'ทึบ'], ['legend', 'ลอดตัวอักษร'], ['pudding', 'ลอดขอบ']];
const CODES = new Set(layoutKeys('full').map((k) => k.code));

/* ข้อมูลจากลิงก์แชร์และที่เก็บในเครื่องถือว่าเชื่อไม่ได้ ดึงเฉพาะค่าที่รู้จักเท่านั้น */
export function sanitize(raw) {
  const r = obj(raw), D = DEFAULTS, g = (k) => obj(r[k]);
  const zone = (z, d) => { const q = obj(z); return { mode: pick(q.mode, MODE_IDS, d.mode), a: hex(q.a, d.a), b: hex(q.b, d.b), speed: num(q.speed, 0, 3, d.speed), bright: num(q.bright, 0, 1.6, d.bright), on: bool(q.on, d.on) }; };
  const all = zone(g('rgb').all, D.rgb.all), zones = {}; for (const k of ZONE_IDS) if (obj(g('rgb').zones)[k]) zones[k] = zone(g('rgb').zones[k], all);
  const at = {}; for (const k in D.fans.at) at[k] = bool(obj(g('fans').at)[k], true);
  const u = g('setup'), E = D.setup, b = g('kb'), K = D.kb, tint = {}; for (const k of TINTS) { const q = obj(g('tint'))[k]; if (q && hex(q.a, '')) tint[k] = { a: hex(q.a, ''), b: hex(q.b, hex(q.a, '')) }; }
  const l = g('lap'), P = D.lap, c = g('mac'), Q = D.mac, big = (v, d) => num(v, 4, 1024, d);
  const s = {
    mode: pick(r.mode, first(MODES3), 'pc'),
    lap: {
      id: pick(l.id, ids(LAPTOPS), P.id), cpu: pick(l.cpu, [...ids(LAP_CPUS), ...ids(APPLE_CHIPS)], P.cpu), gpu: pick(l.gpu, ids(LAP_GPUS), P.gpu), ram: big(l.ram, P.ram), ssd: typeof l.ssd === 'string' ? l.ssd.slice(0, 6) : P.ssd, color: Math.round(num(l.color, 0, 9, 0)), lid: hex0(l.lid), deck: hex0(l.deck), base: hex0(l.base), key: hex0(l.key), leg: hex0(l.leg), pad: hex0(l.pad),
      finish: pick(l.finish, first(FINISHES), ''), skin: pick(l.skin, first(SKINS), 'none'), skinHex: hex(l.skinHex, P.skinHex), angle: Math.round(num(l.angle, 0, 135, P.angle)), stand: pick(l.stand, first(STANDS), 'none'), logo: bool(l.logo, true), bar: bool(l.bar, true), legend: pick(l.legend, first(LEGENDS), 'th'), sound: pick(l.sound, ids(SOUNDS), 'auto'),
    },
    mac: { id: pick(c.id, ids(MACS), Q.id), chip: pick(c.chip, ids(APPLE_CHIPS), Q.chip), ram: big(c.ram, Q.ram), ssd: typeof c.ssd === 'string' ? c.ssd.slice(0, 6) : Q.ssd, color: Math.round(num(c.color, 0, 9, 0)), hex: hex0(c.hex), display: pick(c.display, ids(MONITORS), Q.display), dispHex: hex0(c.dispHex), spot: pick(c.spot, ['right', 'left'], 'right') },
    setup: {
      on: bool(u.on, E.on), spot: pick(u.spot, ['right', 'left', 'floor'], E.spot), monitor: pick(u.monitor, ids(MONITORS), E.monitor), count: pick(u.count, [1, 2], 1), stand: pick(u.stand, ['stock', 'arm'], 'stock'), monColor: hex0(u.monColor), screen: pick(u.screen, SCREENS.map((x) => x[0]), E.screen),
      mouse: pick(u.mouse, ids(MICE), E.mouse), mouseColor: hex0(u.mouseColor), pad: pick(u.pad, ids(PADS), E.pad), padSize: pick(u.padSize, Object.keys(PAD_SIZES), E.padSize), padArt: pick(u.padArt, PAD_ARTS.map((x) => x[0]), ''), padA: hex0(u.padA), padB: hex0(u.padB),
      desk: pick(u.desk, ids(DESKS), E.desk), deskW: num(u.deskW, 1000, 2600, E.deskW), top: pick(u.top, TOPS.map((x) => x[0]), ''), topHex: hex(u.topHex, E.topHex), legs: hex0(u.legs), bar: bool(u.bar, false), halo: bool(u.halo, false), grip: hex0(u.grip),
    }, tint,
    kb: {
      on: bool(b.on, true), id: pick(b.id, ids(KEYBOARDS), K.id), layout: pick(b.layout, Object.keys(LAYOUTS), ''), caps: pick(b.caps, ids(KEYCAPS), ''), profile: pick(b.profile, first(PROFILES), ''), a: hex0(b.a), m: hex0(b.m), c: hex0(b.c), leg: hex0(b.leg), legend: pick(b.legend, first(LEGENDS), 'th'), shine: pick(b.shine, first(SHINES), ''), sw: pick(b.sw, ids(SWITCHES), ''), plate: pick(b.plate, first(PLATES), ''),
      body: hex0(b.body), accent: hex0(b.accent), wire: pick(b.wire, first(WIRES), ''), wireHex: hex0(b.wireHex), rest: pick(b.rest, first(RESTS), 'none'), react: pick(b.react, first(REACTS), 'ripple'), sound: pick(b.sound, ids(SOUNDS), 'auto'), vol: num(b.vol, 0, 1, K.vol), paint: Object.fromEntries(Object.entries(obj(b.paint)).filter(([k, v]) => CODES.has(k) && hex(v, '')).map(([k, v]) => [k, hex(v, '')])),
    },
    case: { id: pick(g('case').id, ids(CASES), D.case.id), color: pick(g('case').color, [...ids(CASE_COLORS), 'custom'], 'black'), hex: hex(g('case').hex, D.case.hex) },
    cpu: { id: pick(g('cpu').id, ids(CPUS), D.cpu.id) }, board: { id: pick(g('board').id, ids(BOARDS), D.board.id) },
    ram: { id: pick(g('ram').id, ids(RAMS), D.ram.id), kit: pick(g('ram').kit, ids(RAM_KITS), D.ram.kit), speed: num(g('ram').speed, 2000, 9000, D.ram.speed) },
    gpu: { chip: pick(g('gpu').chip, ids(GPU_CHIPS), D.gpu.chip), card: pick(g('gpu').card, ids(GPU_CARDS), D.gpu.card), mount: pick(g('gpu').mount, ['horizontal', 'vertical'], 'horizontal'), support: bool(g('gpu').support, true) },
    cooler: { id: pick(g('cooler').id, ids(COOLERS), D.cooler.id), size: pick(g('cooler').size, [240, 280, 360, 420], 360), spot: pick(g('cooler').spot, ['top', 'side', 'front'], 'top'), color: pick(g('cooler').color, ['black', 'white'], 'black'), coolant: hex(g('cooler').coolant, D.cooler.coolant), lcd: pick(g('cooler').lcd, ['temp', 'clock', 'orbit', 'eq', 'text', 'image'], 'temp'), text: typeof g('cooler').text === 'string' ? g('cooler').text.slice(0, 16) : D.cooler.text },
    fans: { id: pick(g('fans').id, ids(FANS), D.fans.id), color: pick(g('fans').color, ['black', 'white'], 'black'), rpm: num(g('fans').rpm, 0, 2400, 1200), at },
    psu: { id: pick(g('psu').id, ids(PSUS), D.psu.id), watt: num(g('psu').watt, 300, 2500, 1200) }, ssd: { id: pick(g('ssd').id, ids(SSDS), D.ssd.id), size: pick(g('ssd').size, SSD_SIZES, '2TB') },
    cables: { type: pick(g('cables').type, ['stock', 'sleeved', 'strimer'], 'sleeved'), a: hex(g('cables').a, D.cables.a), b: hex(g('cables').b, D.cables.b), pattern: pick(g('cables').pattern, ['mix', 'half'], 'mix') },
    rgb: { all, zones }, scene: { id: pick(g('scene').id, SCENE_IDS, 'galaxy'), color: hex(g('scene').color, D.scene.color), expo: num(g('scene').expo, 0.4, 2, 1), bloom: num(g('scene').bloom, 0, 1.2, 0.55) },
    view: { quality: pick(g('view').quality, ['auto', 'low', 'high', 'ultra'], 'auto'), fps: pick(g('view').fps, [60, 120, 0], 120), angle: num(g('view').angle, 0, 360, 0) },
  };
  fix(s); return s;
}

/* ทำให้ทุกชิ้นใส่ด้วยกันได้จริง คืนรายการสิ่งที่ปรับให้ */
export function fix(s, changed = '') {
  const notes = [];
  let cpu = byId(CPUS, s.cpu.id), board = byId(BOARDS, s.board.id), ram = byId(RAMS, s.ram.id);
  if (cpu.socket !== board.socket) {
    if (changed === 'board') { cpu = CPUS.find((c) => c.socket === board.socket); s.cpu.id = cpu.id; notes.push(`เปลี่ยนซีพียูเป็น ${cpu.name} ให้ตรงซ็อกเก็ต ${board.socket}`); }
    else { const old = board; board = BOARDS.find((b) => b.socket === cpu.socket && b.style === old.style) || BOARDS.find((b) => b.socket === cpu.socket); s.board.id = board.id; notes.push(`เปลี่ยนเมนบอร์ดเป็น ${board.brand} ${board.name} ให้ตรงซ็อกเก็ต ${cpu.socket}`); }
  }
  if (ram.ddr !== board.ddr) {
    if (changed === 'ram') { const nb = BOARDS.find((b) => b.ddr === ram.ddr && b.socket === cpu.socket) || BOARDS.find((b) => b.ddr === ram.ddr); s.board.id = nb.id; board = nb; notes.push(`เปลี่ยนเมนบอร์ดเป็น ${nb.brand} ${nb.name} ที่รองรับ ${ram.ddr}`); if (nb.socket !== cpu.socket) { cpu = CPUS.find((c) => c.socket === nb.socket); s.cpu.id = cpu.id; notes.push(`เปลี่ยนซีพียูเป็น ${cpu.name}`); } }
    else { ram = RAMS.find((r) => r.ddr === board.ddr && r.brand === ram.brand) || RAMS.find((r) => r.ddr === board.ddr); s.ram.id = ram.id; notes.push(`เปลี่ยนแรมเป็น ${ram.brand} ${ram.name} ให้ตรงกับบอร์ด ${board.ddr}`); }
  }
  if (!ram.speeds.includes(s.ram.speed)) s.ram.speed = ram.speeds[Math.min(1, ram.speeds.length - 1)];
  const kit = byId(RAM_KITS, s.ram.kit); if (board.form === 'ITX' && kit.n > 2) { s.ram.kit = RAM_KITS.filter((k) => k.n === 2).sort((a, b) => Math.abs(a.gb - kit.gb) - Math.abs(b.gb - kit.gb))[0].id; notes.push('บอร์ด ITX มีช่องแรม 2 ช่อง'); }
  const chip = byId(GPU_CHIPS, s.gpu.chip), cards = cardsFor(chip); if (!cards.some((c) => c.id === s.gpu.card)) { const o = GPU_CARDS.find((c) => c.id === s.gpu.card); s.gpu.card = (cards.find((c) => o && c.brand === o.brand) || cards[0]).id; }
  const cs = byId(CASES, s.case.id); if (s.case.color !== 'custom' && !cs.colors.includes(s.case.color)) s.case.color = cs.colors[0];
  const cl = byId(COOLERS, s.cooler.id);
  if (cl.type !== 'air') {
    const ok = cl.sizes.filter((z) => radFits(cs, z).length);
    if (ok.length && !ok.includes(s.cooler.size)) { const z = ok.reduce((a, b) => (Math.abs(b - s.cooler.size) < Math.abs(a - s.cooler.size) ? b : a)); if (changed) notes.push(`ใช้หม้อน้ำ ${z} มม. ให้พอดีกับเคส`); s.cooler.size = z; }
    const f = radFits(cs, s.cooler.size); if (f.length && !f.includes(s.cooler.spot)) s.cooler.spot = f[0];
  }
  const psu = byId(PSUS, s.psu.id); if (!psu.watts.includes(s.psu.watt)) s.psu.watt = psu.watts.reduce((a, b) => (Math.abs(b - s.psu.watt) < Math.abs(a - s.psu.watt) ? b : a));
  fixLap(s); fixMac(s); notes.push(...(s.mode === 'pc' ? fixDesk(s, changed) : fixBench(s, changed)));
  return notes;
}
/* เลือกค่าที่มีขายจริงของรุ่นนั้น ถ้าไม่มีใช้ค่าที่ใกล้ที่สุด */
const near = (list, v) => (list.includes(v) ? v : list.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a)));
function fixLap(s) {
  const q = s.lap, m = byId(LAPTOPS, q.id), chips = m.apple || m.cpus; if (!chips.includes(q.cpu)) q.cpu = chips[0]; if (!m.colors[q.color]) q.color = 0;
  if (m.apple) q.gpu = 'igp'; else if (!m.gpus.includes(q.gpu)) q.gpu = m.gpus[0];
  q.ram = near(m.apple ? byId(APPLE_CHIPS, q.cpu).rams : m.rams, q.ram); const z = lapSsds(m, q.cpu); if (!z.includes(q.ssd)) q.ssd = z.includes('1TB') ? '1TB' : z[0];
}
function fixMac(s) {
  const q = s.mac, m = byId(MACS, q.id); if (!m.chips.includes(q.chip)) q.chip = m.chips[0]; if (!m.colors[q.color]) q.color = 0;
  q.ram = near(byId(APPLE_CHIPS, q.chip).rams, q.ram); const z = macSsds(m, q.chip); if (!z.includes(q.ssd)) q.ssd = z.includes('1TB') ? '1TB' : z[0];
}
/* โต๊ะของโหมดโน้ตบุ๊กและ Mac: ขยายโต๊ะก่อน ถ้ายังไม่พอเปลี่ยนเป็นจอที่เล็กลง */
function fixBench(s, changed) {
  const u = s.setup, notes = [], k = byId(DESKS, u.desk), pad = byId(PADS, u.pad); if (!pad.sizes.includes(u.padSize)) u.padSize = pad.sizes.includes('l') ? 'l' : pad.sizes.at(-1);
  if (!k.widths.includes(u.deskW)) u.deskW = near(k.widths, u.deskW); if (u.deskW >= benchNeed(s)) return notes;
  if (s.mode === 'mac' && k.widths.at(-1) < benchNeed(s)) { s.mac.display = 'apple-studio-display'; if (changed) notes.push('โต๊ะนี้วางจอใหญ่ไม่พอ ใช้ Studio Display แทน'); }
  const w = k.widths.find((x) => x >= benchNeed(s)) || k.widths.at(-1); if (w > u.deskW) { u.deskW = w; if (changed) notes.push(`ขยายโต๊ะเป็น ${w / 10} ซม. ให้วางได้ครบ`); }
  return notes;
}
/* ไฟของแต่ละโซน เครื่องที่ไฟแป้นเดิมเป็นสีขาวใช้สีขาวจนกว่าจะแต่งเอง */
const WHITE = { mode: 'static', a: '#ffffff', b: '#ffffff', speed: 1, bright: 0.8, on: true };
export function zoneOf(s, id) { const z = s.rgb.zones[id]; if (id === 'laptop' || id === 'lapbar') return z || (byId(LAPTOPS, s.lap.id).white ? WHITE : (id === 'lapbar' && s.rgb.zones.laptop) || s.rgb.all); return z || s.rgb.all; }
/* โต๊ะต้องกว้างพอสำหรับจอและเครื่อง: ขยายโต๊ะก่อน ถ้าสุดแล้วค่อยย้ายเครื่องลงพื้น แล้วจึงลดเหลือจอเดียว */
function fixDesk(s, changed) {
  const u = s.setup, notes = [], m = byId(MONITORS, u.monitor), k = byId(DESKS, u.desk), c = byId(CASES, s.case.id), pad = byId(PADS, u.pad), say = (t) => { if (changed && u.on) notes.push(t); };
  if (!pad.sizes.includes(u.padSize)) u.padSize = pad.sizes.includes('l') ? 'l' : pad.sizes.at(-1);
  if (!k.widths.includes(u.deskW)) u.deskW = k.widths.reduce((a, b) => (Math.abs(b - u.deskW) < Math.abs(a - u.deskW) ? b : a));
  const need = () => deskNeed(m, u.count, u.spot, c, kbNeed(s)), wide = () => k.widths.find((w) => w >= need());
  if (u.deskW >= need()) return notes;
  if (!wide() && u.spot !== 'floor') { u.spot = 'floor'; say('โต๊ะนี้วางจอกับเครื่องคู่กันไม่พอ ย้ายเครื่องลงพื้นให้'); }
  if (!wide() && u.count === 2) { u.count = 1; say('โต๊ะนี้วางสองจอไม่พอ ใช้จอเดียวแทน'); }
  const w = wide() || k.widths.at(-1); if (w > u.deskW) { u.deskW = w; say(`ขยายโต๊ะเป็น ${w / 10} ซม. ให้วางได้ครบ`); }
  return notes;
}
const ADAPTERS = [35, 70, 100, 140, 180, 240, 280, 330, 400, 480];
export function power(s) {
  if (s.mode === 'lap') { const m = byId(LAPTOPS, s.lap.id), c = m.apple ? byId(APPLE_CHIPS, s.lap.cpu) : byId(LAP_CPUS, s.lap.cpu), g = byId(LAP_GPUS, s.lap.gpu), load = Math.round((g.igp ? c.watt : Math.min(c.watt, 65) + g.watt) + 8 + m.size * 0.9), rec = ADAPTERS.find((w) => w >= load * 1.08) || ADAPTERS.at(-1); return { load, rec, cap: rec, ok: true, tight: false }; }
  if (s.mode === 'mac') { const c = byId(APPLE_CHIPS, s.mac.chip), cap = { 'mac-studio': 480, 'mac-mini': 155, 'imac-24': 143 }[s.mac.id]; return { load: Math.round(c.watt + 12 + (s.mac.id === 'imac-24' ? 40 : 0)), rec: cap, cap, ok: true, tight: false }; }
  const cpu = byId(CPUS, s.cpu.id), gpu = byId(GPU_CHIPS, s.gpu.chip), n = Object.values(s.fans.at).filter(Boolean).length * 3;
  const load = Math.round(cpu.watt + gpu.watt + 55 + n * 3 + byId(RAM_KITS, s.ram.kit).n * 5), rec = Math.ceil((load * 1.4) / 50) * 50;
  return { load, rec, cap: s.psu.watt, ok: s.psu.watt >= rec, tight: s.psu.watt >= load * 1.15 && s.psu.watt < rec };
}
const b64 = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const un64 = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));
export const encode = (s) => b64(JSON.stringify(s));
export function decode(t) { try { if (typeof t !== 'string' || t.length > 8000) return null; return sanitize(JSON.parse(un64(t))); } catch { return null; } }

const KEY = 'pc3d-build';
export function load() {
  const h = typeof location !== 'undefined' && location.hash.startsWith('#b=') ? decode(location.hash.slice(3)) : null; if (h) return h;
  try { const t = localStorage.getItem(KEY); if (t) return sanitize(JSON.parse(t)); } catch { /* ใช้ค่าเริ่มต้น */ }
  return sanitize(clone(DEFAULTS));
}
let timer; export function save(s) { clearTimeout(timer); timer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* พื้นที่เต็ม */ } }, 400); }

const RGB = (mode, a, b, x = {}) => ({ all: { mode, a, b, speed: 1, bright: 1, on: true, ...x }, zones: {} });
export const PRESETS = [
  { name: 'ดำล้วน ไฟรุ้ง', sw: ['#15161a', '#ff2e63', '#24d3ff'], s: {} },
  { name: 'ขาวหิมะ', sw: ['#f0f1f3', '#9fdcff', '#ffffff'], s: { case: { id: 'hyte-y70-touch-infinite', color: 'white' }, board: { id: 'gigabyte-x870-aorus-elite-wifi7-ice' }, ram: { id: 'corsair-dominator-titanium-rgb-white', kit: '2x32' }, gpu: { chip: 'rtx-5080', card: 'gigabyte-aorus-master-ice', mount: 'horizontal' }, cooler: { id: 'lian-li-galahad-ii-lcd', color: 'white', lcd: 'orbit' }, fans: { id: 'lian-li-uni-fan-sl-v2', color: 'white' }, psu: { id: 'corsair-rmx-white', watt: 1000 }, cables: { type: 'strimer', a: '#f0f1f3', b: '#cfd3da' }, rgb: RGB('flow', '#8fd8ff', '#ffffff', { speed: 0.7 }), scene: { id: 'aurora' } } },
  { name: 'แดงเดือด', sw: ['#101012', '#ff1f2d', '#5a0a10'], s: { case: { id: 'asus-rog-hyperion-gr701' }, gpu: { chip: 'rx-9070-xt', card: 'powercolor-red-devil', mount: 'horizontal' }, board: { id: 'asus-rog-strix-x870e-e-gaming-wifi' }, cooler: { id: 'corsair-icue-link-titan-rx-rgb' }, fans: { id: 'corsair-icue-link-qx-rgb' }, cables: { a: '#17181b', b: '#b3131e' }, rgb: RGB('breath', '#ff1a24', '#5a0008'), scene: { id: 'cyber' } } },
  { name: 'ชมพูพาสเทล', sw: ['#f2b6c8', '#ffffff', '#9fd8ec'], s: { case: { id: 'montech-sky-two-gx', color: 'pink' }, board: { id: 'asus-rog-strix-x870-a-gaming-wifi' }, ram: { id: 'teamgroup-t-force-delta-rgb-white', kit: '4x16' }, gpu: { chip: 'rtx-5070', card: 'yeston-sakura-sugar', mount: 'vertical' }, cooler: { id: 'deepcool-ls720-se', color: 'white' }, fans: { id: 'corsair-icue-link-rx-rgb', color: 'white' }, psu: { id: 'lian-li-edge-gold-white', watt: 850 }, cables: { a: '#f6c6d5', b: '#ffffff' }, rgb: RGB('candy', '#ff9ec4', '#9fd8ec', { speed: 0.6 }), scene: { id: 'bedroom' } } },
  { name: 'ไม้อุ่น ไร้ไฟ', sw: ['#5b3b26', '#c9ccd1', '#d9c6a5'], s: { case: { id: 'fractal-design-north' }, board: { id: 'asus-proart-x870e-creator-wifi' }, ram: { id: 'crucial-pro-oc', kit: '2x48' }, gpu: { chip: 'rtx-5080', card: 'nvidia-founders-edition' }, cooler: { id: 'noctua-nh-d15-g2' }, fans: { id: 'noctua-nf-a12x25' }, psu: { id: 'seasonic-prime-tx', watt: 1000 }, cables: { a: '#2a2522', b: '#8a6a4a' }, rgb: RGB('static', '#ffb066', '#ffffff', { bright: 0.5 }), scene: { id: 'desk' } } },
  { name: 'ชุดน้ำเปิด', sw: ['#0c1016', '#18c8ff', '#c9ccd1'], s: { case: { id: 'lian-li-o11-dynamic-evo-xl' }, cooler: { id: 'custom-ek', size: 360, coolant: '#12c7ff' }, gpu: { chip: 'rtx-5090', card: 'msi-suprim-soc', mount: 'horizontal' }, board: { id: 'msi-meg-x870e-godlike' }, fans: { id: 'lian-li-uni-fan-tl-lcd' }, cables: { type: 'strimer' }, rgb: RGB('ocean', '#00c8ff', '#0040ff'), scene: { id: 'studio' } } },
  { name: 'ซินธ์เวฟ', sw: ['#2a0f3c', '#ff3dbb', '#35e0ff'], s: { case: { id: 'nzxt-h9-flow-rgb' }, gpu: { chip: 'rtx-4090', card: 'msi-gaming-trio-oc', mount: 'vertical' }, cooler: { id: 'nzxt-kraken-elite-rgb', lcd: 'eq' }, fans: { id: 'nzxt-f120-rgb-duo' }, cables: { type: 'strimer' }, rgb: RGB('flow', '#ff2fb0', '#22d8ff'), scene: { id: 'synth' } } },
  { name: 'ทองหลวง', sw: ['#101012', '#d9b35c', '#fff1c9'], s: { case: { id: 'phanteks-evolv-x2' }, ram: { id: 'g-skill-trident-z5-royal-gold', kit: '4x16' }, board: { id: 'msi-meg-x870e-godlike' }, gpu: { chip: 'rtx-5090', card: 'galax-hof-oc-lab', mount: 'horizontal' }, cooler: { id: 'asus-rog-ryujin-iii-extreme', lcd: 'clock' }, fans: { id: 'phanteks-d30-120-d-rgb' }, cables: { a: '#17181b', b: '#c99a3c' }, rgb: RGB('static', '#ffb52e', '#fff1c9'), scene: { id: 'studio' } } },
];
export function applyPreset(p, keep, desk, kb) { const s = clone(DEFAULTS); if (desk) s.setup = clone(desk); if (kb) s.kb = clone(kb); for (const k in p.s) s[k] = k === 'rgb' ? p.s[k] : { ...s[k], ...p.s[k] }; if (keep) s.view = keep; return sanitize(s); }
export function randomBuild(cur) {
  const R = (l) => l[Math.random() * l.length | 0], hx = () => '#' + [0, 0, 0].map(() => (Math.random() * 256 | 0).toString(16).padStart(2, '0')).join('');
  if (cur.mode !== 'pc') {
    const s = clone(cur), m = R(LAPTOPS), c = R(m.apple || m.cpus), M = R(MACS), k = R(M.chips); s.rgb = { ...RGB(R(MODE_IDS), hx(), hx()), zones: {} }; s.scene.id = R(SCENE_IDS.slice(0, 8));
    s.lap = { ...clone(DEFAULTS.lap), id: m.id, cpu: c, gpu: m.apple ? 'igp' : R(m.gpus), ram: R(m.apple ? byId(APPLE_CHIPS, c).rams : m.rams), ssd: R(lapSsds(m, c)), color: Math.random() * m.colors.length | 0, skin: Math.random() < 0.3 ? R(SKINS)[0] : 'none', skinHex: hx(), legend: cur.lap.legend, sound: cur.lap.sound, angle: 105 + Math.random() * 15 };
    s.mac = { ...clone(DEFAULTS.mac), id: M.id, chip: k, ram: R(byId(APPLE_CHIPS, k).rams), ssd: R(macSsds(M, k)), color: Math.random() * M.colors.length | 0, display: R(MONITORS.filter((x) => x.brand === 'Apple')).id };
    const pad = R(PADS); s.setup = { ...s.setup, mouse: R(MICE).id, pad: pad.id, padArt: '', padA: '', padB: '', desk: R(DESKS).id, top: '', legs: '', mouseColor: '', screen: R(['valley', 'space', 'race', 'flow']) }; s.kb = { ...clone(DEFAULTS.kb), on: cur.kb.on, id: R(KEYBOARDS).id, legend: cur.kb.legend, sound: cur.kb.sound, vol: cur.kb.vol, react: cur.kb.react }; return sanitize(s);
  }
  const s = clone(cur), cs = R(CASES), white = Math.random() < 0.35, board = R(BOARDS), chip = R(GPU_CHIPS.filter((c) => c.size > 0)), cooler = R(COOLERS);
  s.case = { ...s.case, id: cs.id, color: R(cs.colors) }; s.board.id = board.id; s.cpu.id = R(CPUS.filter((c) => c.socket === board.socket)).id; s.ram.id = R(RAMS.filter((r) => r.ddr === board.ddr)).id; s.ram.kit = R(['2x16', '2x32', '4x16']);
  s.gpu = { ...s.gpu, chip: chip.id, card: R(cardsFor(chip)).id, mount: Math.random() < 0.3 ? 'vertical' : 'horizontal' }; s.cooler = { ...s.cooler, id: cooler.id, size: 360, color: white ? 'white' : 'black', coolant: hx() }; s.fans = { ...s.fans, id: R(FANS).id, color: white ? 'white' : 'black' }; s.psu.id = R(PSUS).id; s.psu.watt = 1000; s.ssd.id = R(SSDS).id;
  s.cables = { ...s.cables, type: R(['sleeved', 'sleeved', 'strimer']), a: hx(), b: R(['#17181b', '#f0f1f3']) }; s.rgb = RGB(R(MODE_IDS), hx(), hx()); s.scene.id = R(SCENE_IDS.slice(0, 8)); s.tint = {};
  s.kb = { ...clone(DEFAULTS.kb), on: cur.kb.on, id: R(KEYBOARDS).id, caps: Math.random() < 0.5 ? R(KEYCAPS).id : '', legend: cur.kb.legend, sound: cur.kb.sound, vol: cur.kb.vol, react: cur.kb.react };
  const pad = R(PADS); s.setup = { ...s.setup, monitor: R(MONITORS).id, mouse: R(MICE).id, pad: pad.id, desk: R(DESKS).id, monColor: '', mouseColor: '', padArt: '', padA: '', padB: '', top: '', legs: '', spot: R(['right', 'right', 'left']), screen: R(['valley', 'space', 'race', 'flow']) }; return sanitize(s);
}
