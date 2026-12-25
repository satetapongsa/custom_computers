import { LAPTOPS, LAP_CPUS, LAP_GPUS, APPLE_CHIPS, MACS, MONITORS, MICE, PADS, PAD_SIZES, DESKS, KEYBOARDS, LAYOUTS, LEGENDS, SOUNDS, SCREENS, lapSsds, macSsds, byId } from '../data/index.js';
import { FINISHES, SKINS, STANDS, zoneOf } from '../state.js';
import { kbSpec } from '../parts/kb-layout.js';
import { lapSpec } from '../parts/laptop.js';
import { macSpec } from '../parts/mac.js';
import { layersOf } from '../parts/unit.js';
import { benchNeed } from '../parts/setup-layout.js';
import { h, seg, row, toggle, slider, color } from './dom.js';
import { list, card2, one, lightCard } from './kit.js';

const now = (a, b, c) => h('div', { class: 'now' }, h('small', {}, a), h('b', {}, b), h('span', {}, c));
const pickRow = (label, opts, cur, on) => row(label, h('select', { 'aria-label': label, onchange: (e) => on(e.target.value) }, opts.map(([v, t]) => h('option', { value: String(v), selected: v === cur }, t))));
const screenRow = (s, set, act) => [pickRow('ภาพบนจอ', SCREENS, s.setup.screen, (v) => { if (v === 'image') act.image('screen'); else set((d) => { d.setup.screen = v; }); }), s.setup.screen === 'image' ? h('button', { type: 'button', class: 'btn', onclick: () => act.image('screen') }, 'เลือกรูปขึ้นจอ') : null];
const gb = (v) => (v >= 1024 ? `${v / 1024} TB` : `${v} GB`), clean = (c) => c.name.replace(/ \(.*/, '');
const dots = (list2, cur, on) => list2.map(([n, v], i) => h('button', { type: 'button', class: 'dot', title: n, 'aria-label': n, 'aria-pressed': String(cur === i), style: { background: v }, onclick: () => on(i) }));
const bodySw = (x) => h('span', { class: 'sw2', style: { background: x.colors[0][1], '--ac': x.accent || '#9aa0ab' } });
const THEMES = [['ดำล้วน', '#1b1c1f', '#26282d'], ['ขาวล้วน', '#e4e6e9', '#f2f3f5'], ['เงินดำ', '#c9ccd1', '#1b1c1f'], ['กรมทอง', '#1a2743', '#c99a3c'], ['ชมพูขาว', '#eab4c5', '#f6f2f4'], ['ม่วงฟ้า', '#3a2768', '#5fc6ec'], ['เขียวทหาร', '#4a5240', '#23271f'], ['แดงดำ', '#8f1822', '#17181b']];
const deskItems = (s, act) => {
  const u = s.setup, ms = byId(MICE, u.mouse), pd = byId(PADS, u.pad), dk = byId(DESKS, u.desk), sp = kbSpec(s), it = (k, t, v, c) => h('button', { type: 'button', onclick: () => act.open(k) }, h('span', {}, t), h('b', {}, v), h('i', { style: { background: c } }));
  return [h('h3', {}, 'บนโต๊ะ'), it('keyboard', 'คีย์บอร์ด', s.kb.on ? `${sp.k.brand} ${sp.k.name}` : 'ไม่ได้วาง', sp.c.base), it('mouse', 'เมาส์', `${ms.brand} ${ms.name}`, u.mouseColor || ms.body), it('pad', 'แผ่นรอง', `${pd.brand} ${pd.name}`, u.padA || pd.a), it('desk', 'โต๊ะ', `${dk.brand} ${dk.name}`, '#5b4636')];
};
const kbToggle = (s, set) => toggle('วางคีย์บอร์ดแยก', s.kb.on, (v) => set((d) => { d.kb.on = v; }, 'keyboard'));

export const BENCH_GROUPS = {
  lap: [['', ['custom']], ['โน้ตบุ๊ก', ['lapmodel', 'lapspec', 'lapbody', 'lapkeys', 'inside']], ['บนโต๊ะ', ['keyboard', 'mouse', 'pad', 'desk']], ['บรรยากาศ', ['rgb', 'scene']]],
  mac: [['', ['custom']], ['เครื่อง Mac', ['macmodel', 'macspec', 'macdisplay', 'inside']], ['บนโต๊ะ', ['keyboard', 'mouse', 'pad', 'desk']], ['บรรยากาศ', ['rgb', 'scene']]],
};
export const BENCH_CATS = [['lapmodel', 'รุ่น'], ['lapspec', 'สเปก'], ['lapbody', 'บอดี้'], ['lapkeys', 'แป้นและไฟ'], ['inside', 'ภายใน'], ['macmodel', 'เครื่อง'], ['macspec', 'สเปก'], ['macdisplay', 'จอ']];

/* หน้ารวมของโหมดโน้ตบุ๊กและ Mac */
export function benchCustom(s, set, act) {
  const it = (k, t, v, c) => h('button', { type: 'button', onclick: () => act.open(k) }, h('span', {}, t), h('b', {}, v), c ? h('i', { style: { background: c } }) : h('i', { class: 'nil' }));
  if (s.mode === 'lap') {
    const S = lapSpec(s), { m, q } = S, same = (a, b) => q.lid === a && q.base === a && q.deck === b;
    return [h('p', { class: 'hint' }, 'กดส่วนที่อยากเปลี่ยน หรือคลิกที่ตัวโมเดลได้เลย'),
      card2(h('span', { class: 'lb' }, 'ย้อมสีทั้งเครื่อง'), h('div', { class: 'pairs' }, THEMES.map(([n, a, b]) => h('button', { type: 'button', title: n, 'aria-label': n, 'aria-pressed': String(same(a, b)), style: { background: `linear-gradient(90deg, ${a} 62%, ${b} 62%)` }, onclick: () => set((d) => { Object.assign(d.lap, { lid: a, base: a, deck: b, pad: '', key: '', leg: '' }); }) }))),
        h('button', { type: 'button', class: 'lnk', disabled: !['lid', 'deck', 'base', 'key', 'leg', 'pad', 'finish'].some((k) => q[k]) && q.skin === 'none', onclick: () => set((d) => { Object.assign(d.lap, { lid: '', deck: '', base: '', key: '', leg: '', pad: '', finish: '', skin: 'none' }); }) }, 'คืนสีเดิมทั้งเครื่อง')),
      h('div', { class: 'parts' }, h('h3', {}, 'โน้ตบุ๊ก'), it('lapmodel', 'รุ่น', `${m.brand} ${m.name}`, S.body), it('lapspec', 'ซีพียู', clean(S.chipset)), it('lapspec', 'การ์ดจอ', m.apple ? `จีพียู ${S.chipset.gpu} คอร์` : S.gpu.name), it('lapspec', 'แรม', `${gb(q.ram)} · ${q.ssd}`), it('lapbody', 'ฝาหลัง', FINISHES.find((f) => f[0] === q.finish)[1], S.lid), it('lapkeys', 'แป้นพิมพ์', LEGENDS.find((x) => x[0] === q.legend)[1], S.key), it('inside', 'ภายใน', 'แยกชั้นดูเมนบอร์ด'), deskItems(s, act)), card2(kbToggle(s, set))];
  }
  const { m, body, chipset } = macSpec(s), q = s.mac, dp = byId(MONITORS, q.display);
  return [h('p', { class: 'hint' }, 'กดส่วนที่อยากเปลี่ยน หรือคลิกที่ตัวโมเดลได้เลย'), h('div', { class: 'parts' }, h('h3', {}, 'เครื่อง Mac'), it('macmodel', 'รุ่น', m.name, body), it('macspec', 'ชิป', chipset.name), it('macspec', 'แรม', `${gb(q.ram)} · ${q.ssd}`), m.id === 'imac-24' ? null : it('macdisplay', 'จอ', `${dp.brand} ${dp.name}`, q.dispHex || dp.body), it('inside', 'ภายใน', 'แยกชั้นดูเมนบอร์ด'), deskItems(s, act)), card2(kbToggle(s, set))];
}

export const BENCH_PANELS = {
  lapmodel(s, set, redraw, act) {
    const { m, q } = lapSpec(s); void redraw;
    return [now(m.brand, m.name, m.spec), card2(row('สี', h('div', { class: 'cols' }, dots(m.colors, q.lid || q.deck || q.base ? -1 : q.color, (i) => set((d) => { Object.assign(d.lap, { color: i, lid: '', deck: '', base: '', key: '', leg: '', pad: '' }); })))), screenRow(s, set, act), row('วางบน', seg(STANDS, q.stand, (v) => set((d) => { d.lap.stand = v; }), 'ขาตั้ง')), slider('มุมเปิดจอ', 0, 135, 1, q.angle, (v) => `${v}°`, (v) => act.angle(v))),
      list('laptop', LAPTOPS, m.id, (x) => set((d) => { d.lap = { ...d.lap, id: x.id, color: 0, lid: '', deck: '', base: '', key: '', leg: '', pad: '', finish: '', skin: 'none', cpu: (x.apple || x.cpus)[0], gpu: x.apple ? 'igp' : x.gpus[0] }; }, 'laptop'), { swatch: bodySw, note: (x) => x.kind })];
  },
  lapspec(s, set) {
    const { m, q, chipset, gpu } = lapSpec(s), put = (k) => (v) => set((d) => { d.lap[k] = v; }, 'lap'), big = (l, cur, on, sub) => h('div', { class: 'parts pick' }, l.map((x) => h('button', { type: 'button', 'aria-pressed': String(x.id === cur), onclick: () => on(x.id) }, h('b', {}, x.name), h('small', {}, sub ? sub(x) : x.spec)))), cpus = m.apple ? m.apple.map((i) => byId(APPLE_CHIPS, i)) : m.cpus.map((i) => byId(LAP_CPUS, i)), gpus = m.gpus.map((i) => byId(LAP_GPUS, i)), rams = m.apple ? chipset.rams : m.rams, ssds = lapSsds(m, q.cpu);
    return [now(m.name, m.apple ? clean(chipset) : `${chipset.name}`, `${m.apple ? `จีพียู ${chipset.gpu} คอร์` : gpu.name} · ${gb(q.ram)} · ${q.ssd}`),
      h('div', { class: 'parts' }, h('h3', {}, m.apple ? 'ชิป' : 'ซีพียู')), big(cpus, q.cpu, put('cpu')), m.apple ? null : [h('div', { class: 'parts' }, h('h3', {}, 'การ์ดจอ')), big(gpus, q.gpu, put('gpu'), (x) => (x.igp ? x.spec : `${x.vram} · สูงสุด ${x.watt}W`))],
      card2(row(m.apple ? 'แรมรวม' : 'แรม', seg(rams.map((v) => [v, gb(v)]), q.ram, put('ram'), 'แรม')), row('ความจุ', seg(ssds.map((v) => [v, v]), q.ssd, put('ssd'), 'ความจุ')), h('p', { class: 'hint' }, m.apple ? 'แรมอยู่บนชิป เปลี่ยนภายหลังไม่ได้ ตัวเลือกจึงขึ้นกับชิป' : m.slots ? `แรมเสียบ ${m.slots} ช่อง ถอดเปลี่ยนเองได้` : 'แรมบัดกรีบนบอร์ด เลือกให้พอตั้งแต่แรก')),
      h('p', { class: 'hint' }, `จอ ${m.size} นิ้ว ${m.res} ${m.hz}Hz ${m.panel} · ตัวเครื่อง ${m.dims.map((v) => Math.round(v)).join(' × ')} มม.`)];
  },
  lapbody(s, set, redraw) {
    const S = lapSpec(s), { m, q } = S, put = (k) => (v) => set((d) => { d.lap[k] = v; }), out = [now('บอดี้', FINISHES.find((f) => f[0] === q.finish)[1] === 'เดิม' ? `ผิวเดิมของ ${m.brand}` : `ผิว${FINISHES.find((f) => f[0] === q.finish)[1]}`, 'แต่งแยกฝาหลัง ตัวเครื่อง และฝาล่างได้')]; void redraw;
    out.push(card2(row('สีจากโรงงาน', h('div', { class: 'cols' }, dots(m.colors, q.lid || q.deck || q.base ? -1 : q.color, (i) => set((d) => { Object.assign(d.lap, { color: i, lid: '', deck: '', base: '' }); })))), one('ฝาหลัง', 'สีฝา', q.lid, S.lid, put('lid')), one('ตัวเครื่อง', 'สีรอบแป้น', q.deck, S.deck, put('deck')), one('ฝาล่าง', 'สีฝาล่าง', q.base, S.base, put('base')), one('ทัชแพด', 'สีทัชแพด', q.pad, S.pad, put('pad'))),
      card2(row('ผิว', seg(FINISHES, q.finish, put('finish'), 'ผิวบอดี้')), pickRow('ลายฝาหลัง', SKINS, q.skin, put('skin')), q.skin !== 'none' ? row('สีลาย', h('div', { class: 'cols' }, color('สีลาย', q.skinHex, put('skinHex')))) : null, toggle('โลโก้หลังฝา', q.logo, put('logo')), m.bar ? toggle('แถบไฟรอบเครื่อง', q.bar, put('bar')) : null),
      card2(h('span', { class: 'lb' }, 'ชุดสี'), h('div', { class: 'pairs' }, THEMES.map(([n, a, b]) => h('button', { type: 'button', title: n, 'aria-label': n, 'aria-pressed': String(q.lid === a && q.deck === b), style: { background: `linear-gradient(90deg, ${a} 62%, ${b} 62%)` }, onclick: () => set((d) => { Object.assign(d.lap, { lid: a, base: a, deck: b }); }) })))));
    return out;
  },
  lapkeys(s, set, redraw, act) {
    const S = lapSpec(s), { q, m } = S, put = (k) => (v) => set((d) => { d.lap[k] = v; }), Z = zoneOf(s, 'laptop'); void redraw;
    return [now('แป้นพิมพ์', `ไฟใต้แป้น${Z.on ? '' : 'ปิดอยู่'}`, m.white && !s.rgb.zones.laptop ? 'เดิมเป็นไฟขาว เลือกสีเพื่อเปลี่ยนเป็น RGB' : 'แต่งสีแป้น ตัวอักษร และไฟได้'), h('button', { type: 'button', class: 'btn go', onclick: act.type }, 'ใช้แป้นนี้พิมพ์จริง'),
      card2(one('ปุ่ม', 'สีปุ่ม', q.key, S.key, put('key')), one('ตัวอักษร', 'สีตัวอักษร', q.leg, S.leg, put('leg')), pickRow('ภาษาบนปุ่ม', LEGENDS, q.legend, put('legend'))), h('div', { class: 'parts snd' }, h('h3', {}, 'เสียงพิมพ์'), [{ id: 'auto', name: 'ตามเครื่อง', desc: m.apple || m.white ? 'รุ่นนี้ได้เสียงนุ่ม' : 'รุ่นนี้ได้เสียงสวิตช์เตี้ย' }, ...SOUNDS.filter((x) => x.lap)].map((x) => h('button', { type: 'button', 'aria-pressed': String(x.id === q.sound), onclick: () => { put('sound')(x.id); act.demo(); } }, h('b', {}, x.name), h('small', {}, x.desc)))), card2(slider('ความดัง', 0, 1, 0.05, s.kb.vol, (v) => `${Math.round(v * 100)}%`, (v) => set((d) => { d.kb.vol = v; }, '', true))), h('div', { class: 'parts' }, h('h3', {}, 'ไฟใต้แป้น')), lightCard(s, set, 'laptop'), s.rgb.zones.laptop ? h('button', { type: 'button', class: 'btn', onclick: () => set((d) => { delete d.rgb.zones.laptop; }) }, 'คืนไฟเดิม') : null];
  },
  inside(s, set, redraw, act) {
    const L = layersOf(s), U = act.unit; void set;
    return [now('ภายใน', U.explodeTo ? 'กำลังแยกชั้น' : 'ประกอบอยู่', 'กดดูใกล้ หรือกดป้ายบนภาพ เพื่อส่องทีละชั้น'), h('button', { type: 'button', class: 'btn go', onclick: () => { act.explode(!U.explodeTo); redraw(); } }, U.explodeTo ? 'ประกอบกลับ' : 'แยกเลเยอร์'), card2(slider('ระยะห่างแต่ละชั้น', 0.35, 1.5, 0.05, U.gap, (v) => `${Math.round(v * 100)}%`, (v) => { U.gap = v; })),
      card2(h('span', { class: 'lb' }, 'แสดงชั้น'), [...L].reverse().map(([id, t]) => h('div', { class: 'lay' }, toggle(t, !U.hide[id], (v) => { if (v) delete U.hide[id]; else U.hide[id] = true; redraw(); }), h('button', { type: 'button', class: 'lnk', onclick: () => act.near(id) }, 'ดูใกล้'))), Object.keys(U.hide).length ? h('button', { type: 'button', class: 'lnk', onclick: () => act.near('') }, 'แสดงทุกชั้น') : null), h('p', { class: 'hint' }, 'ผังภายในจัดตามโครงสร้างเครื่องประเภทนี้ ตำแหน่งชิปจริงของแต่ละรุ่นอาจต่างไป')];
  },
  macmodel(s, set, redraw, act) {
    const { m, q, body } = macSpec(s), imac = m.id === 'imac-24'; void redraw;
    return [now('Apple', m.name, m.spec), card2(row('สี', h('div', { class: 'cols' }, dots(m.colors, q.hex ? -1 : q.color, (i) => set((d) => { d.mac.color = i; d.mac.hex = ''; })))), one('แต่งสีเอง', 'ตัวเครื่อง', q.hex, body, (v) => set((d) => { d.mac.hex = v; })), imac ? screenRow(s, set, act) : row('วางเครื่อง', seg([['left', 'ซ้ายจอ'], ['right', 'ขวาจอ']], q.spot, (v) => set((d) => { d.mac.spot = v; }), 'ตำแหน่งเครื่อง'))),
      list('mac', MACS, m.id, (x) => set((d) => { d.mac = { ...d.mac, id: x.id, color: 0, hex: '', chip: x.chips[0] }; }, 'mac'), { group: () => 'Apple', swatch: bodySw })];
  },
  macspec(s, set) {
    const { m, q, chipset } = macSpec(s), put = (k) => (v) => set((d) => { d.mac[k] = v; }, 'mac');
    return [now(m.name, chipset.name, `${gb(q.ram)} · ${q.ssd}`), h('div', { class: 'parts' }, h('h3', {}, 'ชิป')), h('div', { class: 'parts pick' }, m.chips.map((i) => byId(APPLE_CHIPS, i)).map((x) => h('button', { type: 'button', 'aria-pressed': String(x.id === q.chip), onclick: () => put('chip')(x.id) }, h('b', {}, x.name), h('small', {}, x.spec)))), card2(row('แรมรวม', seg(chipset.rams.map((v) => [v, gb(v)]), q.ram, put('ram'), 'แรม')), row('ความจุ', seg(macSsds(m, q.chip).map((v) => [v, v]), q.ssd, put('ssd'), 'ความจุ')), h('p', { class: 'hint' }, 'การ์ดจอและแรมอยู่บนชิปเดียวกัน ตัวเลือกแรมจึงขึ้นกับชิป'))];
  },
  macdisplay(s, set, redraw, act) {
    const q = s.mac; void redraw; if (q.id === 'imac-24') return [now('จอ', 'จอในตัว iMac', '23.5 นิ้ว 4480×2520'), card2(screenRow(s, set, act))]; const m = byId(MONITORS, q.display), max = byId(DESKS, s.setup.desk).widths.at(-1), apple = MONITORS.filter((x) => x.brand === 'Apple');
    return [now(m.brand, m.name, m.spec), card2(screenRow(s, set, act), one('แต่งสีเอง', 'ตัวจอ', q.dispHex, m.body, (v) => set((d) => { d.mac.dispHex = v; }))), list('macdisplay', [...apple, ...MONITORS.filter((x) => x.brand !== 'Apple')], m.id, (x) => set((d) => { d.mac.display = x.id; d.mac.dispHex = ''; }, 'display'), { note: (x) => (benchNeed({ ...s, mac: { ...q, display: x.id } }) > max ? 'โต๊ะนี้วางไม่พอ' : '') })];
  },
};
/* รายการสรุปของโหมดโน้ตบุ๊กและ Mac */
export function benchSummary(s, own = false) {
  const n = (l, id) => { const x = byId(l, id); return `${x.brand} ${x.name}`; }, u = s.setup, out = [];
  if (s.mode === 'lap') { const { m, q, chipset, gpu } = lapSpec(s); out.push(['โน้ตบุ๊ก', `${m.brand} ${m.name}`], [m.apple ? 'ชิป' : 'ซีพียู', m.apple ? chipset.name : `${chipset.brand} ${chipset.name}`], ['การ์ดจอ', m.apple ? `จีพียู ${chipset.gpu} คอร์` : gpu.igp ? gpu.name : `GeForce ${gpu.name} ${gpu.vram}`], ['แรม', gb(q.ram)], ['เอสเอสดี', q.ssd], ['จอ', `${m.size} นิ้ว ${m.res} ${m.hz}Hz ${m.panel}`]); }
  else { const { m, q, chipset } = macSpec(s); out.push(['เครื่อง', m.name], ['ชิป', chipset.name], ['การ์ดจอ', `จีพียู ${chipset.gpu} คอร์`], ['แรม', gb(q.ram)], ['เอสเอสดี', q.ssd], ['จอ', m.id === 'imac-24' ? 'ในตัว 23.5 นิ้ว 4480×2520' : n(MONITORS, q.display)]); }
  if (own) return out; const sp = kbSpec(s); return [...out, ...(s.kb.on ? [['คีย์บอร์ด', `${n(KEYBOARDS, s.kb.id)} ${LAYOUTS[sp.layout].name}`], ['สวิตช์', `${sp.sw.brand} ${sp.sw.name}`], ['คีย์แคป', sp.capset.name]] : []), ['เมาส์', n(MICE, u.mouse)], ['แผ่นรอง', `${n(PADS, u.pad)} ${PAD_SIZES[u.padSize][2]}`], ['โต๊ะ', `${n(DESKS, u.desk)} ${u.deskW / 10} ซม.`]];
}
