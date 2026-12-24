import { CPUS, GPU_CHIPS, GPU_COMBOS, cardsFor, BOARDS, RAMS, RAM_KITS, COOLERS, FANS, PSUS, SSDS, SSD_SIZES, CASES, CASE_COLORS, byId } from '../data/index.js';
import { radFits } from '../parts/layout.js';
import { MODES, ZONES } from '../core/led.js';
import { LCD_MODES } from '../core/lcd.js';
import { SCENES } from '../scenes/index.js';
import { power } from '../state.js';
import { h, seg, row, toggle, slider, color } from './dom.js';

const mem = { brand: {}, q: {}, gpuTab: 'chip', zone: 'all' };
const mark = (sw) => h('span', { class: 'sw', style: { background: sw } });

/* รายการสินค้าพร้อมค้นหาและกรองแบรนด์ */
function list(key, items, cur, onPick, { group = (x) => x.brand, note = () => '', sub = (x) => x.spec, title = (x) => x.name, swatch } = {}) {
  const groups = [...new Set(items.map(group))]; if (mem.brand[key] && !groups.includes(mem.brand[key])) mem.brand[key] = null;
  const box = h('div', { class: 'items', role: 'listbox', 'aria-label': 'รายการรุ่น' }), cnt = h('span', { class: 'cnt' }), chips = h('div', { class: 'chips' });
  const draw = () => {
    const q = (mem.q[key] || '').toLowerCase().trim(), b = mem.brand[key], l = items.filter((x) => (!b || group(x) === b) && (!q || `${x.brand} ${title(x)} ${sub(x)}`.toLowerCase().includes(q)));
    cnt.textContent = `${l.length} รุ่น`; box.replaceChildren(...l.map((x) => { const n = note(x); return h('button', { type: 'button', class: 'it', role: 'option', 'aria-selected': String(x.id === cur), 'data-id': x.id, onclick: () => onPick(x) }, swatch ? swatch(x) : null, h('span', { class: 'tx' }, h('b', {}, title(x)), h('small', {}, sub(x)), n ? h('em', {}, n) : null), h('span', { class: 'br' }, x.brand)); })); if (!l.length) box.append(h('p', { class: 'none' }, 'ไม่พบรุ่นที่ค้นหา ลองพิมพ์ชื่อสั้นลง'));
    chips.replaceChildren(...[null, ...groups].map((g) => h('button', { type: 'button', 'aria-pressed': String((b || null) === g), onclick: () => { mem.brand[key] = g; draw(); } }, g || 'ทั้งหมด')));
  };
  const inp = h('input', { type: 'search', placeholder: 'ค้นหารุ่น', 'aria-label': 'ค้นหารุ่น', maxlength: '40', oninput: (e) => { mem.q[key] = e.target.value; draw(); } }); inp.value = mem.q[key] || ''; draw();
  return h('section', { class: 'list' }, h('div', { class: 'find' }, inp, cnt), chips, box);
}
const card2 = (...c) => h('section', { class: 'opts' }, c);
const sel = (x) => h('div', { class: 'now' }, h('small', {}, x.brand), h('b', {}, x.name), h('span', {}, x.spec));

export const CATS = [
  ['case', 'เคส'], ['cpu', 'ซีพียู'], ['board', 'เมนบอร์ด'], ['ram', 'แรม'], ['gpu', 'การ์ดจอ'], ['cooler', 'ระบายร้อน'], ['fans', 'พัดลม'], ['psu', 'เพาเวอร์'], ['ssd', 'เอสเอสดี'], ['cables', 'สายไฟ'], ['rgb', 'ไฟ RGB'], ['scene', 'ฉากหลัง'],
];
export const PANELS = {
  case(s, set) {
    const c = byId(CASES, s.case.id);
    return [sel(c), card2(row('สีเคส', h('div', { class: 'cols' }, c.colors.map((id) => { const k = CASE_COLORS.find((x) => x.id === id); return h('button', { type: 'button', class: 'dot', 'aria-label': k.name, title: k.name, 'aria-pressed': String(s.case.color === id), style: { background: k.hex }, onclick: () => set((d) => { d.case.color = id; }) }); }), color('สีเอง', s.case.hex, (v) => set((d) => { d.case.hex = v; d.case.color = 'custom'; }))))), list('case', CASES, s.case.id, (x) => set((d) => { d.case.id = x.id; }, 'case'))];
  },
  cpu(s, set) { const b = byId(BOARDS, s.board.id); return [sel(byId(CPUS, s.cpu.id)), list('cpu', CPUS, s.cpu.id, (x) => set((d) => { d.cpu.id = x.id; }, 'cpu'), { group: (x) => x.series, note: (x) => (x.socket !== b.socket ? 'จะเปลี่ยนเมนบอร์ดให้ด้วย' : '') })]; },
  board(s, set) { const c = byId(CPUS, s.cpu.id); return [sel(byId(BOARDS, s.board.id)), list('board', [...BOARDS].sort((a, b) => (b.socket === c.socket) - (a.socket === c.socket)), s.board.id, (x) => set((d) => { d.board.id = x.id; }, 'board'), { note: (x) => (x.socket !== c.socket ? 'จะเปลี่ยนซีพียูให้ด้วย' : '') })]; },
  ram(s, set) {
    const r = byId(RAMS, s.ram.id), b = byId(BOARDS, s.board.id), sw = (x) => h('span', { class: 'sw2', style: { background: x.body, '--ac': x.accent } });
    return [sel(r), card2(row('ความจุ', h('select', { 'aria-label': 'ความจุ', onchange: (e) => set((d) => { d.ram.kit = e.target.value; }, 'kit') }, RAM_KITS.map((k) => h('option', { value: k.id, selected: k.id === s.ram.kit, disabled: b.form === 'ITX' && k.n > 2 }, `${k.gb} GB (${k.id.replace('x', ' × ')})`)))), row('ความเร็ว', seg(r.speeds.map((v) => [v, String(v)]), s.ram.speed, (v) => set((d) => { d.ram.speed = v; }), 'ความเร็ว'))), list('ram', RAMS, s.ram.id, (x) => set((d) => { d.ram.id = x.id; }, 'ram'), { swatch: sw, note: (x) => (x.ddr !== b.ddr ? `บอร์ดนี้ใช้ ${b.ddr} จะเปลี่ยนบอร์ดให้` : '') })];
  },
  gpu(s, set, redraw) {
    const chip = byId(GPU_CHIPS, s.gpu.chip), cards = cardsFor(chip), cd = byId(cards, s.gpu.card), sw = (x) => h('span', { class: 'sw2', style: { background: x.body, '--ac': x.accent } });
    const fans = (x) => `${x.fans} พัดลม · ยาว ${x.len} มม.${x.led.length ? ' · มีไฟ' : ''}`;
    return [h('div', { class: 'now' }, h('small', {}, cd.brand), h('b', {}, `${chip.name} ${cd.name}`), h('span', {}, `${chip.spec} · รวมทั้งหมด ${GPU_COMBOS.toLocaleString('en')} แบบ`)), card2(row('ติดตั้ง', seg([['horizontal', 'แนวนอน'], ['vertical', 'แนวตั้ง']], s.gpu.mount, (v) => set((d) => { d.gpu.mount = v; }, 'mount'), 'แนวติดตั้ง')), s.gpu.mount === 'horizontal' ? toggle('ขาค้ำการ์ดจอ', s.gpu.support, (v) => set((d) => { d.gpu.support = v; })) : null),
      h('div', { class: 'tabs', role: 'tablist' }, [['chip', 'ชิป'], ['card', `รุ่นการ์ด (${cards.length})`]].map(([k, t]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(mem.gpuTab === k), onclick: () => { mem.gpuTab = k; redraw(); } }, t))),
      mem.gpuTab === 'chip' ? list('chip', GPU_CHIPS, s.gpu.chip, (x) => { mem.gpuTab = 'card'; mem.brand.card = null; mem.q.card = ''; set((d) => { d.gpu.chip = x.id; }, 'gpu'); }, { group: (x) => x.series }) : list('card', cards, cd.id, (x) => set((d) => { d.gpu.card = x.id; }), { swatch: sw, sub: fans })];
  },
  cooler(s, set, redraw, act) {
    const c = byId(COOLERS, s.cooler.id), cs = byId(CASES, s.case.id), out = [sel(c)], o = [];
    if (c.type !== 'air') { o.push(row('หม้อน้ำ', seg(c.sizes.map((z) => [z, String(z), !radFits(cs, z).length]), s.cooler.size, (v) => set((d) => { d.cooler.size = v; }, 'rad'), 'ขนาดหม้อน้ำ'))); const f = radFits(cs, s.cooler.size); o.push(row('ตำแหน่ง', seg([['top', 'บน'], cs.kind === 'dual' ? ['side', 'ข้าง'] : ['front', 'หน้า']].map(([v, t]) => [v, t, !f.includes(v)]), s.cooler.spot, (v) => set((d) => { d.cooler.spot = v; }), 'ตำแหน่ง'))); o.push(row('สี', seg([['black', 'ดำ'], ['white', 'ขาว']], s.cooler.color, (v) => set((d) => { d.cooler.color = v; }), 'สี'))); }
    if (c.type === 'loop') o.push(row('สีน้ำยา', h('div', { class: 'cols' }, ['#18c8ff', '#ff2a3c', '#39ff88', '#ffffff', '#ff7ac8', '#8a4bff', '#ff9a1f'].map((v) => h('button', { type: 'button', class: 'dot', 'aria-label': v, 'aria-pressed': String(v === s.cooler.coolant), style: { background: v }, onclick: () => set((d) => { d.cooler.coolant = v; }) })), color('สีเอง', s.cooler.coolant, (v) => set((d) => { d.cooler.coolant = v; })))));
    o.push(row('ภาพบนจอ', h('select', { 'aria-label': 'ภาพบนจอ', onchange: (e) => set((d) => { d.cooler.lcd = e.target.value; }) }, LCD_MODES.map(([v, t]) => h('option', { value: v, selected: v === s.cooler.lcd }, t)))));
    if (s.cooler.lcd === 'text') o.push(row('ข้อความ', h('input', { type: 'text', maxlength: '16', value: s.cooler.text, 'aria-label': 'ข้อความบนจอ', onchange: (e) => set((d) => { d.cooler.text = e.target.value; }) }))); if (s.cooler.lcd === 'image') o.push(h('button', { type: 'button', class: 'btn', onclick: () => act.image('lcd') }, 'เลือกรูปขึ้นจอ'));
    out.push(card2(o), list('cooler', COOLERS, s.cooler.id, (x) => set((d) => { d.cooler.id = x.id; }, 'cooler'))); void redraw; return out;
  },
  fans(s, set) {
    const f = byId(FANS, s.fans.id), cs = byId(CASES, s.case.id), P = [['top', 'บน'], ['side', 'ข้าง'], ['front', 'หน้า'], ['bottom', 'ล่าง'], ['rear', 'หลัง']].filter(([k]) => cs.slots[k]);
    return [sel(f), card2(row('ตำแหน่ง', h('div', { class: 'multi' }, P.map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(s.fans.at[k]), onclick: () => set((d) => { d.fans.at[k] = !d.fans.at[k]; }) }, t)))), f.white ? row('สี', seg([['black', 'ดำ'], ['white', 'ขาว']], s.fans.color, (v) => set((d) => { d.fans.color = v; }), 'สีพัดลม')) : null, slider('ความเร็วรอบ', 0, 2400, 50, s.fans.rpm, (v) => `${v} RPM`, (v) => set((d) => { d.fans.rpm = v; }, '', true))), list('fans', FANS, s.fans.id, (x) => set((d) => { d.fans.id = x.id; }))];
  },
  psu(s, set) { const p = byId(PSUS, s.psu.id), w = power(s); return [sel(p), card2(row('กำลังไฟ', seg(p.watts.map((v) => [v, `${v}`]), s.psu.watt, (v) => set((d) => { d.psu.watt = v; }), 'กำลังไฟ')), h('p', { class: `hint ${w.ok ? '' : 'bad'}` }, w.ok ? `เครื่องนี้กินไฟราว ${w.load} วัตต์ เพาเวอร์พอเหลือ` : `เครื่องนี้กินไฟราว ${w.load} วัตต์ แนะนำ ${w.rec} วัตต์ขึ้นไป`)), list('psu', PSUS, s.psu.id, (x) => set((d) => { d.psu.id = x.id; }, 'psu'))]; },
  ssd(s, set) { return [sel(byId(SSDS, s.ssd.id)), card2(row('ความจุ', seg(SSD_SIZES.map((v) => [v, v]), s.ssd.size, (v) => set((d) => { d.ssd.size = v; }), 'ความจุ'))), list('ssd', SSDS, s.ssd.id, (x) => set((d) => { d.ssd.id = x.id; }))]; },
  cables(s, set) {
    const c = s.cables, P = [['#1b1c20', '#7d828c'], ['#17181b', '#b3131e'], ['#f0f1f3', '#cfd3da'], ['#17181b', '#1f6fe0'], ['#f0f1f3', '#f6a8c4'], ['#17181b', '#c99a3c'], ['#2c1a4a', '#35e0ff'], ['#17181b', '#38c172']];
    return [h('div', { class: 'now' }, h('small', {}, 'สายไฟ'), h('b', {}, { stock: 'สายเดิมสีดำ', sleeved: 'สายถักแยกเส้น', strimer: 'สายถักพร้อมแผ่นไฟ' }[c.type]), h('span', {}, 'เมนบอร์ด 24 พิน ซีพียู และการ์ดจอ')), card2(row('แบบ', seg([['stock', 'สายเดิม'], ['sleeved', 'สายถัก'], ['strimer', 'แผ่นไฟ']], c.type, (v) => set((d) => { d.cables.type = v; }), 'แบบสาย')), c.type !== 'stock' ? [row('ลาย', seg([['mix', 'สลับสี'], ['half', 'แบ่งครึ่ง']], c.pattern, (v) => set((d) => { d.cables.pattern = v; }), 'ลาย')), row('สี', h('div', { class: 'cols' }, color('สีหลัก', c.a, (v) => set((d) => { d.cables.a = v; })), color('สีรอง', c.b, (v) => set((d) => { d.cables.b = v; })))), h('div', { class: 'pairs' }, P.map(([a, b]) => h('button', { type: 'button', 'aria-label': `คู่สี ${a} ${b}`, 'aria-pressed': String(a === c.a && b === c.b), style: { background: `linear-gradient(90deg, ${a} 62%, ${b} 62%)` }, onclick: () => set((d) => { d.cables.a = a; d.cables.b = b; }) })))] : null)];
  },
  rgb(s, set, redraw) {
    const z = mem.zone, cur = z === 'all' ? s.rgb.all : s.rgb.zones[z] || s.rgb.all, own = z === 'all' || !!s.rgb.zones[z], m = MODES.find((x) => x.id === cur.mode);
    const ed = (f, live) => set((d) => { if (z === 'all') f(d.rgb.all); else { d.rgb.zones[z] ||= { ...d.rgb.all }; f(d.rgb.zones[z]); } }, '', live);
    const pal = [['#00d5ff', '#ff2bd6'], ['#ff1a24', '#5a0008'], ['#7c3aff', '#00e5ff'], ['#ffb52e', '#fff1c9'], ['#39ff88', '#0066ff'], ['#ff7ac8', '#9fd8ec'], ['#ffffff', '#6ea8ff'], ['#ff5a1f', '#ffd21f']];
    return [h('div', { class: 'now' }, h('small', {}, 'ไฟ RGB'), h('b', {}, m.name), h('span', {}, z === 'all' ? 'ใช้กับทุกชิ้นที่ไม่ได้ตั้งแยก' : own ? 'ชิ้นนี้ตั้งแยกจากตัวอื่น' : 'ชิ้นนี้ใช้ค่าตามทุกชิ้น')),
      h('div', { class: 'chips zones' }, [{ id: 'all', name: 'ทุกชิ้น' }, ...ZONES].map((x) => h('button', { type: 'button', 'aria-pressed': String(z === x.id), class: s.rgb.zones[x.id] ? 'own' : '', onclick: () => { mem.zone = x.id; redraw(); } }, x.name))),
      z !== 'all' && own ? h('button', { type: 'button', class: 'btn', onclick: () => set((d) => { delete d.rgb.zones[z]; }) }, 'กลับไปใช้ไฟเดียวกับทุกชิ้น') : z === 'all' && Object.keys(s.rgb.zones).length ? h('button', { type: 'button', class: 'btn', onclick: () => set((d) => { d.rgb.zones = {}; }) }, 'ซิงก์ทุกชิ้นให้เหมือนกัน') : null,
      card2(toggle('เปิดไฟ', cur.on, (v) => ed((q) => { q.on = v; })), h('div', { class: 'modes', role: 'radiogroup', 'aria-label': 'รูปแบบไฟ' }, MODES.map((x) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(x.id === cur.mode), onclick: () => ed((q) => { q.mode = x.id; }) }, h('i', { class: `fx fx-${x.id}`, style: { '--a': cur.a, '--b': cur.b } }), h('span', {}, x.name)))),
        m.colors ? [row(m.colors === 2 ? 'สองสี' : 'สี', h('div', { class: 'cols' }, color('สีหลัก', cur.a, (v) => ed((q) => { q.a = v; }, true)), m.colors === 2 ? color('สีรอง', cur.b, (v) => ed((q) => { q.b = v; }, true)) : null)), h('div', { class: 'pairs' }, pal.map(([a, b]) => h('button', { type: 'button', 'aria-label': `คู่สี ${a} ${b}`, 'aria-pressed': String(a === cur.a && b === cur.b), style: { background: `linear-gradient(90deg, ${a}, ${b})` }, onclick: () => ed((q) => { q.a = a; q.b = b; }) })))] : null,
        slider('ความเร็วไฟ', 0, 3, 0.05, cur.speed, (v) => `${v.toFixed(2)}×`, (v) => ed((q) => { q.speed = v; }, true)), slider('ความสว่าง', 0, 1.6, 0.05, cur.bright, (v) => `${Math.round(v * 100)}%`, (v) => ed((q) => { q.bright = v; }, true)))];
  },
  scene(s, set, redraw, act) {
    const c = SCENES.find((x) => x.id === s.scene.id); void redraw;
    return [h('div', { class: 'now' }, h('small', {}, 'ฉากหลัง'), h('b', {}, c.name), h('span', {}, c.desc)), h('div', { class: 'scenes' }, SCENES.map((x) => h('button', { type: 'button', 'aria-pressed': String(x.id === s.scene.id), onclick: () => (x.id === 'photo' ? act.image('scene') : set((d) => { d.scene.id = x.id; })) }, h('i', { class: `bg bg-${x.id}`, style: x.id === 'color' ? { background: s.scene.color } : {} }), h('span', {}, x.name)))),
      card2(s.scene.id === 'color' ? row('สีพื้นหลัง', h('div', { class: 'cols' }, color('เลือกสี', s.scene.color, (v) => set((d) => { d.scene.color = v; })))) : null, slider('ความสว่างฉาก', 0.4, 2, 0.05, s.scene.expo, (v) => `${Math.round(v * 100)}%`, (v) => set((d) => { d.scene.expo = v; }, '', true)), slider('แสงฟุ้ง', 0, 1.2, 0.05, s.scene.bloom, (v) => `${Math.round(v * 100)}%`, (v) => set((d) => { d.scene.bloom = v; }, '', true)), row('ภาพ', seg([['low', 'เบา'], ['auto', 'อัตโนมัติ'], ['high', 'สูง'], ['ultra', 'สุด']], s.view.quality, (v) => set((d) => { d.view.quality = v; }), 'คุณภาพภาพ')), row('เฟรม', seg([[60, '60'], [120, '120'], [0, 'เต็มจอ']], s.view.fps, (v) => set((d) => { d.view.fps = v; }), 'เฟรมต่อวินาที')), h('p', { class: 'hint' }, 'ใช้ความละเอียดเต็มของจอเสมอ โหมดอัตโนมัติจะลดให้เฉพาะตอนเครื่องไม่ทัน โหมดสุดเพิ่มเงาสะท้อนพื้นในบางฉาก'))];
  },
};
export function summary(s) {
  const n = (l, id) => { const x = byId(l, id); return `${x.brand} ${x.name}`; }, cl = byId(COOLERS, s.cooler.id), chip = byId(GPU_CHIPS, s.gpu.chip), cd = byId(cardsFor(chip), s.gpu.card), kit = byId(RAM_KITS, s.ram.kit);
  return [['เคส', n(CASES, s.case.id)], ['ซีพียู', n(CPUS, s.cpu.id)], ['เมนบอร์ด', n(BOARDS, s.board.id)], ['แรม', `${n(RAMS, s.ram.id)} ${kit.gb} GB (${kit.id.replace('x', '×')}) ${s.ram.speed}`], ['การ์ดจอ', `${cd.brand} ${chip.name} ${cd.name}`], ['ระบายร้อน', `${cl.brand} ${cl.name}${cl.type !== 'air' ? ` ${s.cooler.size} มม.` : ''}`], ['พัดลม', n(FANS, s.fans.id)], ['เพาเวอร์', `${n(PSUS, s.psu.id)} ${s.psu.watt}W`], ['เอสเอสดี', `${n(SSDS, s.ssd.id)} ${s.ssd.size}`]];
}
export { mark };
