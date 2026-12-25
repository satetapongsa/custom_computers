import { CPUS, GPU_CHIPS, GPU_COMBOS, cardsFor, BOARDS, BOARD_STYLES, RAMS, RAM_KITS, COOLERS, FANS, PSUS, SSDS, SSD_SIZES, CASES, CASE_COLORS, MONITORS, SCREENS, MICE, PADS, PAD_SIZES, PAD_ARTS, DESKS, TOPS, KEYBOARDS, KEYCAPS, SWITCHES, PLATES, LAYOUTS, PROFILES, LEGENDS, SOUNDS, byId } from '../data/index.js';
import { radFits } from '../parts/layout.js';
import { MODES, ZONES } from '../core/led.js';
import { LCD_MODES } from '../core/lcd.js';
import { SCENES } from '../scenes/index.js';
import { power, TINTS, REACTS, RESTS, WIRES, SHINES } from '../state.js';
import { kbSpec } from '../parts/kb-layout.js';
import { caseHex } from '../parts/pc.js';
import { deskNeed, kbNeed } from '../parts/setup-layout.js';
import { h, seg, row, toggle, slider, color } from './dom.js';

const mem = { brand: {}, q: {}, gpuTab: 'chip', kbTab: 'kb', brush: '#ff5a7c', zone: 'all' };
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

/* สีเดิมจากโรงงานของแต่ละชิ้น */
const stock = {
  board: (s) => { const t = BOARD_STYLES[byId(BOARDS, s.board.id).style]; return [t.hs, t.ac]; }, ram: (s) => { const r = byId(RAMS, s.ram.id); return [r.body, r.accent]; }, gpu: (s) => { const c = byId(cardsFor(byId(GPU_CHIPS, s.gpu.chip)), s.gpu.card); return [c.body, c.accent]; },
  cooler: (s) => { const c = byId(COOLERS, s.cooler.id); return c.type === 'air' ? [c.fanBody, c.blade] : [c.body || '#17181b', c.metal || c.body || '#17181b']; }, fans: (s) => { const f = byId(FANS, s.fans.id); return s.fans.color === 'white' && f.white ? ['#eceef1', '#f4f5f7'] : [f.body, f.blade]; }, psu: (s) => { const p = byId(PSUS, s.psu.id); return [p.body, p.accent]; }, ssd: (s) => { const p = byId(SSDS, s.ssd.id); return [p.body, p.accent]; },
};
const tones = (s, k) => (s.tint[k] ? [s.tint[k].a, s.tint[k].b] : stock[k](s)).map((c) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : '#17181b'));
/* แถวแต่งสีเอง ใช้ได้กับทุกชิ้นในเครื่อง */
function tint(k, s, set, names = ['ตัวหลัก', 'ลายตัด']) {
  const [a, b] = tones(s, k), put = (f) => set((d) => { const [x, y] = tones(d, k); d.tint[k] = { a: x, b: y }; f(d.tint[k]); });
  return row('แต่งสีเอง', h('div', { class: 'cols' }, color(names[0], a, (v) => put((t) => { t.a = v; })), color(names[1], b, (v) => put((t) => { t.b = v; })), s.tint[k] ? h('button', { type: 'button', class: 'lnk', onclick: () => set((d) => { delete d.tint[k]; }) }, 'สีเดิม') : null));
}
const one = (label, name, val, orig, on) => row(label, h('div', { class: 'cols' }, color(name, val || orig, on), val ? h('button', { type: 'button', class: 'lnk', onclick: () => on('') }, 'สีเดิม') : null));
const deskOff = (s, set) => (s.setup.on ? null : card2(toggle('แสดงชุดโต๊ะคอม', false, () => set((d) => { d.setup.on = true; }))));
const THEMES = [['ดำล้วน', '#17181b', '#2c2e34'], ['ขาวล้วน', '#eceef0', '#c9ccd2'], ['ดำแดง', '#17181b', '#c0202c'], ['กรมทอง', '#16233f', '#c99a3c'], ['ชมพูขาว', '#f2b6c8', '#ffffff'], ['ม่วงฟ้า', '#33205c', '#35c9ff'], ['เขียวทหาร', '#4a5240', '#d08a3a'], ['ฟ้าขาว', '#9ccbe6', '#ffffff']];

export const GROUPS = [['', ['custom']], ['ในเครื่อง', ['case', 'cpu', 'board', 'ram', 'gpu', 'cooler', 'fans', 'psu', 'ssd', 'cables']], ['บนโต๊ะ', ['monitor', 'keyboard', 'mouse', 'pad', 'desk']], ['บรรยากาศ', ['rgb', 'scene']]];
export const CATS = [
  ['custom', 'คัสตอม'], ['monitor', 'จอคอม'], ['keyboard', 'คีย์บอร์ด'], ['mouse', 'เมาส์'], ['pad', 'แผ่นรอง'], ['desk', 'โต๊ะ'],
  ['case', 'เคส'], ['cpu', 'ซีพียู'], ['board', 'เมนบอร์ด'], ['ram', 'แรม'], ['gpu', 'การ์ดจอ'], ['cooler', 'ระบายร้อน'], ['fans', 'พัดลม'], ['psu', 'เพาเวอร์'], ['ssd', 'เอสเอสดี'], ['cables', 'สายไฟ'], ['rgb', 'ไฟ RGB'], ['scene', 'ฉากหลัง'],
];
export const PANELS = {
  /* ศูนย์รวม: เห็นทุกชิ้นในหน้าเดียว กดเพื่อเปลี่ยนรุ่นหรือแต่งสี */
  custom(s, set, redraw, act) {
    const L = Object.fromEntries(summary(s)), u = s.setup, mo = byId(MONITORS, u.monitor), ms = byId(MICE, u.mouse), pd = byId(PADS, u.pad), dk = byId(DESKS, u.desk), sp = kbSpec(s), hex = { keyboard: sp.c.base, case: caseHex(s), cables: s.cables.a, monitor: u.monColor || mo.body, mouse: u.mouseColor || ms.body, pad: u.padA || pd.a, desk: u.top === 'custom' ? u.topHex : TOPS.find((t) => t[0] === (u.top || dk.top))[2] }; void redraw;
    const nm = { cables: { stock: 'สายเดิม', sleeved: 'สายถัก', strimer: 'แผ่นไฟ' }[s.cables.type] }, item = (k, t, v) => h('button', { type: 'button', onclick: () => act.open(k) }, h('span', {}, t), h('b', {}, v), h('i', { style: { background: hex[k] || (stock[k] ? tones(s, k)[0] : '#3a3e49') } }));
    const all = (f) => set((d) => f(d));
    return [h('p', { class: 'hint' }, 'กดชิ้นที่อยากเปลี่ยน หรือคลิกที่ตัวโมเดลได้เลย'),
      card2(h('span', { class: 'lb' }, 'ย้อมสีทั้งเครื่อง'), h('div', { class: 'pairs' }, THEMES.map(([n, a, b]) => h('button', { type: 'button', title: n, 'aria-label': n, 'aria-pressed': String(TINTS.every((k) => s.tint[k]?.a === a && s.tint[k]?.b === b)), style: { background: `linear-gradient(90deg, ${a} 62%, ${b} 62%)` }, onclick: () => all((d) => { for (const k of TINTS) d.tint[k] = { a, b }; d.case.color = 'custom'; d.case.hex = a; d.cables.a = a; d.cables.b = b; }) }))),
        h('button', { type: 'button', class: 'lnk', disabled: !Object.keys(s.tint).length, onclick: () => all((d) => { d.tint = {}; if (d.case.color === 'custom') d.case.color = byId(CASES, d.case.id).colors[0]; }) }, 'คืนสีเดิมทุกชิ้น')),
      h('div', { class: 'parts' }, h('h3', {}, 'ในเครื่อง'), item('case', 'เคส', L['เคส']), item('cpu', 'ซีพียู', L['ซีพียู']), item('board', 'เมนบอร์ด', L['เมนบอร์ด']), item('ram', 'แรม', L['แรม']), item('gpu', 'การ์ดจอ', L['การ์ดจอ']), item('cooler', 'ระบายร้อน', L['ระบายร้อน']), item('fans', 'พัดลม', L['พัดลม']), item('psu', 'เพาเวอร์', L['เพาเวอร์']), item('ssd', 'เอสเอสดี', L['เอสเอสดี']), item('cables', 'สายไฟ', nm.cables),
        h('h3', {}, 'บนโต๊ะ'), item('monitor', 'จอคอม', `${mo.brand} ${mo.name}${u.count === 2 ? ' × 2' : ''}`), item('keyboard', 'คีย์บอร์ด', s.kb.on ? `${sp.k.brand} ${sp.k.name}` : 'ไม่ได้วาง'), item('mouse', 'เมาส์', `${ms.brand} ${ms.name}`), item('pad', 'แผ่นรอง', `${pd.brand} ${pd.name}`), item('desk', 'โต๊ะ', `${dk.brand} ${dk.name}`)),
      card2(toggle('แสดงชุดโต๊ะคอม', u.on, (v) => set((d) => { d.setup.on = v; })))];
  },
  monitor(s, set, redraw, act) {
    const u = s.setup, m = byId(MONITORS, u.monitor), c = byId(CASES, s.case.id), k = byId(DESKS, u.desk), max = k.widths.at(-1); void redraw;
    return [sel(m), deskOff(s, set), card2(row('จำนวน', seg([[1, 'จอเดียว'], [2, 'สองจอ', deskNeed(m, 2, 'floor', c, kbNeed(s)) > max]], u.count, (v) => set((d) => { d.setup.count = v; }, 'count'), 'จำนวนจอ')), row('ขาตั้ง', seg([['stock', 'ขาเดิม'], ['arm', 'แขนจับจอ']], u.stand, (v) => set((d) => { d.setup.stand = v; }), 'ขาตั้ง')),
      row('ภาพบนจอ', h('select', { 'aria-label': 'ภาพบนจอ', onchange: (e) => { if (e.target.value === 'image') act.image('screen'); else set((d) => { d.setup.screen = e.target.value; }); } }, SCREENS.map(([v, t]) => h('option', { value: v, selected: v === u.screen }, t)))), u.screen === 'image' ? h('button', { type: 'button', class: 'btn', onclick: () => act.image('screen') }, 'เลือกรูปขึ้นจอ') : null, one('แต่งสีเอง', 'ตัวจอ', u.monColor, m.body, (v) => set((d) => { d.setup.monColor = v; })), toggle('โคมแขวนบนจอ', u.bar, (v) => set((d) => { d.setup.bar = v; })), toggle('ไฟฟุ้งหลังจอ', u.halo, (v) => set((d) => { d.setup.halo = v; }))),
    list('monitor', MONITORS, m.id, (x) => set((d) => { d.setup.monitor = x.id; }, 'monitor'), { note: (x) => (deskNeed(x, 1, u.spot, c, kbNeed(s)) > max && u.spot !== 'floor' ? 'จะย้ายเครื่องลงพื้นให้' : '') })];
  },
  keyboard(s, set, redraw, act) {
    const q = s.kb, sp = kbSpec(s), tab = mem.kbTab, put = (k) => (v) => set((d) => { d.kb[k] = v; }), pickOf = (label, opts, cur, k) => row(label, h('select', { 'aria-label': label, onchange: (e) => put(k)(e.target.value) }, opts.map(([v, t]) => h('option', { value: v, selected: v === cur }, t)))), sw = (a, b) => h('span', { class: 'sw2', style: { background: a, '--ac': b } });
    const back = (keys) => (keys.some((k) => q[k]) ? h('button', { type: 'button', class: 'lnk', onclick: () => set((d) => { for (const k of keys) d.kb[k] = ''; }) }, 'ของเดิม') : null), out = [h('div', { class: 'now' }, h('small', {}, sp.k.brand), h('b', {}, sp.k.name), h('span', {}, `${LAYOUTS[sp.layout].name} · ${sp.sw.name} · ${sp.capset.name}`))];
    if (!s.setup.on) out.push(deskOff(s, set)); if (!q.on) return [...out, card2(toggle('วางคีย์บอร์ดบนโต๊ะ', false, put('on')))];
    out.push(h('button', { type: 'button', class: 'btn go', onclick: act.type }, 'ใช้คีย์บอร์ดนี้พิมพ์จริง'), h('div', { class: 'tabs', role: 'tablist' }, [['kb', 'รุ่น'], ['caps', 'คีย์แคป'], ['sw', 'สวิตช์'], ['snd', 'เสียง']].map(([k, t]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(tab === k), onclick: () => { mem.kbTab = k; act.brush(null); act.bare(k === 'sw'); redraw(); } }, t))));
    if (tab === 'kb') out.push(card2(row('ขนาด', seg(['60', '65', '75', 'tkl', '96', 'full'].map((k) => [k, LAYOUTS[k].name.replace(/[^\d]/g, '') + '%']), sp.layout, put('layout'), 'ขนาดคีย์บอร์ด')),
      row('แต่งสีเอง', h('div', { class: 'cols' }, color('ตัวเคส', sp.body, put('body')), color('ลายตัด', sp.accent, put('accent')), back(['body', 'accent']))), row('สาย', seg(WIRES, sp.wire, put('wire'), 'สาย')), sp.wire !== 'none' ? row('สีสาย', h('div', { class: 'cols' }, color('สีสาย', sp.wireHex, put('wireHex')), back(['wireHex']))) : null, row('รองข้อมือ', seg(RESTS, q.rest, put('rest'), 'ที่รองข้อมือ')), toggle('วางคีย์บอร์ดบนโต๊ะ', true, put('on'))),
    list('keyboard', KEYBOARDS, sp.k.id, (x) => set((d) => { Object.assign(d.kb, { id: x.id, layout: '', caps: '', profile: '', a: '', m: '', c: '', leg: '', shine: '', sw: '', plate: '', body: '', accent: '', wire: '', wireHex: '', paint: {} }); }, 'keyboard'), { swatch: (x) => sw(x.body, byId(KEYCAPS, x.caps).base) }));
    if (tab === 'caps') {
      const painted = Object.keys(q.paint).length; out.push(card2(sp.low ? null : pickOf('ทรง', PROFILES.filter((p) => p[0] !== 'low'), sp.profile, 'profile'), pickOf('ตัวอักษร', LEGENDS, q.legend, 'legend'), sp.led ? row('แสงลอด', seg(SHINES, sp.shine || 'none', put('shine'), 'แสงลอดคีย์แคป')) : null,
        row('แต่งสีเอง', h('div', { class: 'cols' }, color('ปุ่มหลัก', sp.c.base, put('a')), color('ปุ่มข้าง', sp.c.mod, put('m')), color('ปุ่มเน้น', sp.c.acc, put('c')), color('ตัวอักษร', sp.c.leg, put('leg')), back(['a', 'm', 'c', 'leg']))),
        row('ทีละปุ่ม', h('div', { class: 'cols' }, color('สีพู่กัน', mem.brush, (v) => { mem.brush = v; if (act.painting()) act.brush(v); }), h('button', { type: 'button', class: 'lnk', 'aria-pressed': String(act.painting()), onclick: () => { act.brush(act.painting() ? null : mem.brush); redraw(); } }, act.painting() ? 'หยุดระบาย' : 'เริ่มระบาย'), painted ? h('button', { type: 'button', class: 'lnk', onclick: () => set((d) => { d.kb.paint = {}; }) }, `ล้าง ${painted} ปุ่ม`) : null)), act.painting() ? h('p', { class: 'hint' }, 'คลิกปุ่มบนคีย์บอร์ดเพื่อลงสี คลิกซ้ำเพื่อเอาออก') : null),
      list('caps', KEYCAPS, sp.capset.id, (x) => set((d) => { Object.assign(d.kb, { caps: x.id, profile: '', a: '', m: '', c: '', leg: '', shine: '' }); }), { swatch: (x) => sw(x.base, x.acc), sub: (x) => `ทรง${PROFILES.find((p) => p[0] === x.profile)[1]}${x.shine ? ' · แสงลอด' : ''}`, group: (x) => PROFILES.find((p) => p[0] === x.profile)[1] }));
    }
    if (tab === 'sw') out.push(card2(pickOf('เพลต', PLATES, sp.plate.id, 'plate'), h('p', { class: 'hint' }, 'ยกคีย์แคปขึ้นให้เห็นสวิตช์ เพลตและสวิตช์เปลี่ยนเสียงพิมพ์ด้วย')), list('switch', SWITCHES, sp.sw.id, (x) => { set((d) => { d.kb.sw = x.id; }); act.demo(); }, { swatch: (x) => sw(x.top, x.stem) }));
    if (tab === 'snd') out.push(card2(slider('ความดัง', 0, 1, 0.05, q.vol, (v) => `${Math.round(v * 100)}%`, (v) => set((d) => { d.kb.vol = v; }, '', true)), row('ไฟตอนกด', seg(REACTS, q.react, put('react'), 'ไฟตอนกด'))), h('div', { class: 'parts snd' }, [['', SOUNDS.filter((x) => x.id === 'auto')], ['อัดจากสวิตช์จริง', SOUNDS.filter((x) => x.real)], ['เสียงสังเคราะห์', SOUNDS.filter((x) => !x.real && x.id !== 'auto')]].map(([g, l]) => [g ? h('h3', {}, g) : null, l.map((x) => h('button', { type: 'button', 'aria-pressed': String(x.id === q.sound), onclick: () => { set((d) => { d.kb.sound = x.id; }); act.demo(); } }, h('b', {}, x.name), h('small', {}, x.desc)))])));
    return out;
  },
  mouse(s, set) {
    const u = s.setup, m = byId(MICE, u.mouse); return [sel(m), deskOff(s, set), card2(one('แต่งสีเอง', 'ตัวเมาส์', u.mouseColor, m.body, (v) => set((d) => { d.setup.mouseColor = v; })), h('div', { class: 'cols' }, ['#1a1b1f', '#eceef0', '#f2b6c8', '#c0202c', '#1f6fe0', '#6b4fd0', '#39b98a', '#e0a93b'].map((v) => h('button', { type: 'button', class: 'dot', 'aria-label': v, 'aria-pressed': String(v === u.mouseColor), style: { background: v }, onclick: () => set((d) => { d.setup.mouseColor = v; }) }))), row('เทปกันลื่น', h('div', { class: 'cols' }, color('สีเทป', u.grip || '#26272b', (v) => set((d) => { d.setup.grip = v; })), u.grip ? h('button', { type: 'button', class: 'lnk', onclick: () => set((d) => { d.setup.grip = ''; }) }, 'แกะออก') : null))), list('mouse', MICE, m.id, (x) => set((d) => { d.setup.mouse = x.id; }))];
  },
  pad(s, set) {
    const u = s.setup, p = byId(PADS, u.pad); return [sel(p), deskOff(s, set), card2(row('ขนาด', seg(p.sizes.map((k) => [k, `${PAD_SIZES[k][2]} ${PAD_SIZES[k][0] / 10}×${PAD_SIZES[k][1] / 10}`]), u.padSize, (v) => set((d) => { d.setup.padSize = v; }), 'ขนาด')), row('ลาย', h('select', { 'aria-label': 'ลาย', onchange: (e) => set((d) => { d.setup.padArt = e.target.value; }) }, [['', 'ลายเดิมของรุ่น'], ...PAD_ARTS].map(([v, t]) => h('option', { value: v, selected: v === u.padArt }, t)))),
      row('แต่งสีเอง', h('div', { class: 'cols' }, color('พื้น', u.padA || p.a, (v) => set((d) => { d.setup.padA = v; })), color('ลาย', u.padB || p.b, (v) => set((d) => { d.setup.padB = v; })), u.padA || u.padB ? h('button', { type: 'button', class: 'lnk', onclick: () => set((d) => { d.setup.padA = d.setup.padB = ''; }) }, 'สีเดิม') : null))),
    list('pad', PADS, p.id, (x) => set((d) => { d.setup.pad = x.id; d.setup.padArt = d.setup.padA = d.setup.padB = ''; }), { swatch: (x) => h('span', { class: 'sw2', style: { background: x.a, '--ac': x.b } }) })];
  },
  desk(s, set) {
    const u = s.setup, k = byId(DESKS, u.desk), m = byId(MONITORS, u.monitor), c = byId(CASES, s.case.id), cur = u.top || k.top;
    return [sel(k), card2(toggle('แสดงชุดโต๊ะคอม', u.on, (v) => set((d) => { d.setup.on = v; })), row('วางเครื่อง', seg([['left', 'ซ้าย', deskNeed(m, u.count, 'left', c, kbNeed(s)) > k.widths.at(-1)], ['right', 'ขวา', deskNeed(m, u.count, 'right', c, kbNeed(s)) > k.widths.at(-1)], ['floor', 'บนพื้น']], u.spot, (v) => set((d) => { d.setup.spot = v; }, 'spot'), 'ตำแหน่งเครื่อง')),
      row('กว้าง', seg(k.widths.map((w) => [w, `${w / 10}`, w < deskNeed(m, u.count, u.spot, c, kbNeed(s)) && w !== k.widths.at(-1)]), u.deskW, (v) => set((d) => { d.setup.deskW = v; }, 'width'), 'ความกว้างเป็นเซนติเมตร')),
      row('หน้าโต๊ะ', h('div', { class: 'cols' }, TOPS.filter((t) => t[2]).map(([v, t, hx]) => h('button', { type: 'button', class: 'dot', title: t, 'aria-label': t, 'aria-pressed': String(v === cur), style: { background: hx }, onclick: () => set((d) => { d.setup.top = v; }) })), color('สีเอง', u.topHex, (v) => set((d) => { d.setup.topHex = v; d.setup.top = 'custom'; })))), one('ขาโต๊ะ', 'สีขา', u.legs, k.metal, (v) => set((d) => { d.setup.legs = v; }))),
    list('desk', DESKS, k.id, (x) => set((d) => { d.setup.desk = x.id; d.setup.top = ''; d.setup.legs = ''; }, 'desk'))];
  },
  case(s, set) {
    const c = byId(CASES, s.case.id);
    return [sel(c), card2(row('สีเคส', h('div', { class: 'cols' }, c.colors.map((id) => { const k = CASE_COLORS.find((x) => x.id === id); return h('button', { type: 'button', class: 'dot', 'aria-label': k.name, title: k.name, 'aria-pressed': String(s.case.color === id), style: { background: k.hex }, onclick: () => set((d) => { d.case.color = id; }) }); }), color('สีเอง', s.case.hex, (v) => set((d) => { d.case.hex = v; d.case.color = 'custom'; }))))), list('case', CASES, s.case.id, (x) => set((d) => { d.case.id = x.id; }, 'case'))];
  },
  cpu(s, set) { const b = byId(BOARDS, s.board.id); return [sel(byId(CPUS, s.cpu.id)), list('cpu', CPUS, s.cpu.id, (x) => set((d) => { d.cpu.id = x.id; }, 'cpu'), { group: (x) => x.series, note: (x) => (x.socket !== b.socket ? 'จะเปลี่ยนเมนบอร์ดให้ด้วย' : '') })]; },
  board(s, set) { const c = byId(CPUS, s.cpu.id); return [sel(byId(BOARDS, s.board.id)), card2(tint('board', s, set, ['แผ่นระบาย', 'ลายตัด'])), list('board', [...BOARDS].sort((a, b) => (b.socket === c.socket) - (a.socket === c.socket)), s.board.id, (x) => set((d) => { d.board.id = x.id; }, 'board'), { note: (x) => (x.socket !== c.socket ? 'จะเปลี่ยนซีพียูให้ด้วย' : '') })]; },
  ram(s, set) {
    const r = byId(RAMS, s.ram.id), b = byId(BOARDS, s.board.id), sw = (x) => h('span', { class: 'sw2', style: { background: x.body, '--ac': x.accent } });
    return [sel(r), card2(row('ความจุ', h('select', { 'aria-label': 'ความจุ', onchange: (e) => set((d) => { d.ram.kit = e.target.value; }, 'kit') }, RAM_KITS.map((k) => h('option', { value: k.id, selected: k.id === s.ram.kit, disabled: b.form === 'ITX' && k.n > 2 }, `${k.gb} GB (${k.id.replace('x', ' × ')})`)))), row('ความเร็ว', seg(r.speeds.map((v) => [v, String(v)]), s.ram.speed, (v) => set((d) => { d.ram.speed = v; }), 'ความเร็ว')), tint('ram', s, set)), list('ram', RAMS, s.ram.id, (x) => set((d) => { d.ram.id = x.id; }, 'ram'), { swatch: sw, note: (x) => (x.ddr !== b.ddr ? `บอร์ดนี้ใช้ ${b.ddr} จะเปลี่ยนบอร์ดให้` : '') })];
  },
  gpu(s, set, redraw) {
    const chip = byId(GPU_CHIPS, s.gpu.chip), cards = cardsFor(chip), cd = byId(cards, s.gpu.card), sw = (x) => h('span', { class: 'sw2', style: { background: x.body, '--ac': x.accent } });
    const fans = (x) => `${x.fans} พัดลม · ยาว ${x.len} มม.${x.led.length ? ' · มีไฟ' : ''}`;
    return [h('div', { class: 'now' }, h('small', {}, cd.brand), h('b', {}, `${chip.name} ${cd.name}`), h('span', {}, `${chip.spec} · รวมทั้งหมด ${GPU_COMBOS.toLocaleString('en')} แบบ`)), card2(row('ติดตั้ง', seg([['horizontal', 'แนวนอน'], ['vertical', 'แนวตั้ง']], s.gpu.mount, (v) => set((d) => { d.gpu.mount = v; }, 'mount'), 'แนวติดตั้ง')), s.gpu.mount === 'horizontal' ? toggle('ขาค้ำการ์ดจอ', s.gpu.support, (v) => set((d) => { d.gpu.support = v; })) : null, tint('gpu', s, set)),
      h('div', { class: 'tabs', role: 'tablist' }, [['chip', 'ชิป'], ['card', `รุ่นการ์ด (${cards.length})`]].map(([k, t]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(mem.gpuTab === k), onclick: () => { mem.gpuTab = k; redraw(); } }, t))),
      mem.gpuTab === 'chip' ? list('chip', GPU_CHIPS, s.gpu.chip, (x) => { mem.gpuTab = 'card'; mem.brand.card = null; mem.q.card = ''; set((d) => { d.gpu.chip = x.id; }, 'gpu'); }, { group: (x) => x.series }) : list('card', cards, cd.id, (x) => set((d) => { d.gpu.card = x.id; }), { swatch: sw, sub: fans })];
  },
  cooler(s, set, redraw, act) {
    const c = byId(COOLERS, s.cooler.id), cs = byId(CASES, s.case.id), out = [sel(c)], o = [];
    if (c.type !== 'air') { o.push(row('หม้อน้ำ', seg(c.sizes.map((z) => [z, String(z), !radFits(cs, z).length]), s.cooler.size, (v) => set((d) => { d.cooler.size = v; }, 'rad'), 'ขนาดหม้อน้ำ'))); const f = radFits(cs, s.cooler.size); o.push(row('ตำแหน่ง', seg([['top', 'บน'], cs.kind === 'dual' ? ['side', 'ข้าง'] : ['front', 'หน้า']].map(([v, t]) => [v, t, !f.includes(v)]), s.cooler.spot, (v) => set((d) => { d.cooler.spot = v; }), 'ตำแหน่ง'))); o.push(row('สี', seg([['black', 'ดำ'], ['white', 'ขาว']], s.cooler.color, (v) => set((d) => { d.cooler.color = v; }), 'สี'))); }
    if (c.type === 'loop') o.push(row('สีน้ำยา', h('div', { class: 'cols' }, ['#18c8ff', '#ff2a3c', '#39ff88', '#ffffff', '#ff7ac8', '#8a4bff', '#ff9a1f'].map((v) => h('button', { type: 'button', class: 'dot', 'aria-label': v, 'aria-pressed': String(v === s.cooler.coolant), style: { background: v }, onclick: () => set((d) => { d.cooler.coolant = v; }) })), color('สีเอง', s.cooler.coolant, (v) => set((d) => { d.cooler.coolant = v; })))));
    o.push(row('ภาพบนจอ', h('select', { 'aria-label': 'ภาพบนจอ', onchange: (e) => set((d) => { d.cooler.lcd = e.target.value; }) }, LCD_MODES.map(([v, t]) => h('option', { value: v, selected: v === s.cooler.lcd }, t)))));
    if (s.cooler.lcd === 'text') o.push(row('ข้อความ', h('input', { type: 'text', maxlength: '16', value: s.cooler.text, 'aria-label': 'ข้อความบนจอ', onchange: (e) => set((d) => { d.cooler.text = e.target.value; }) }))); if (s.cooler.lcd === 'image') o.push(h('button', { type: 'button', class: 'btn', onclick: () => act.image('lcd') }, 'เลือกรูปขึ้นจอ'));
    o.push(tint('cooler', s, set, c.type === 'air' ? ['กรอบพัดลม', 'ใบพัด'] : ['หัวปั๊ม', c.type === 'loop' ? 'บล็อกน้ำ' : 'ขอบ'])); out.push(card2(o), list('cooler', COOLERS, s.cooler.id, (x) => set((d) => { d.cooler.id = x.id; }, 'cooler'))); void redraw; return out;
  },
  fans(s, set) {
    const f = byId(FANS, s.fans.id), cs = byId(CASES, s.case.id), P = [['top', 'บน'], ['side', 'ข้าง'], ['front', 'หน้า'], ['bottom', 'ล่าง'], ['rear', 'หลัง']].filter(([k]) => cs.slots[k]);
    return [sel(f), card2(row('ตำแหน่ง', h('div', { class: 'multi' }, P.map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(s.fans.at[k]), onclick: () => set((d) => { d.fans.at[k] = !d.fans.at[k]; }) }, t)))), f.white ? row('สี', seg([['black', 'ดำ'], ['white', 'ขาว']], s.fans.color, (v) => set((d) => { d.fans.color = v; delete d.tint.fans; }), 'สีพัดลม')) : null, tint('fans', s, set, ['กรอบ', 'ใบพัด']), slider('ความเร็วรอบ', 0, 2400, 50, s.fans.rpm, (v) => `${v} RPM`, (v) => set((d) => { d.fans.rpm = v; }, '', true))), list('fans', FANS, s.fans.id, (x) => set((d) => { d.fans.id = x.id; }))];
  },
  psu(s, set) { const p = byId(PSUS, s.psu.id), w = power(s); return [sel(p), card2(row('กำลังไฟ', seg(p.watts.map((v) => [v, `${v}`]), s.psu.watt, (v) => set((d) => { d.psu.watt = v; }), 'กำลังไฟ')), tint('psu', s, set), h('p', { class: `hint ${w.ok ? '' : 'bad'}` }, w.ok ? `เครื่องนี้กินไฟราว ${w.load} วัตต์ เพาเวอร์พอเหลือ` : `เครื่องนี้กินไฟราว ${w.load} วัตต์ แนะนำ ${w.rec} วัตต์ขึ้นไป`)), list('psu', PSUS, s.psu.id, (x) => set((d) => { d.psu.id = x.id; }, 'psu'))]; },
  ssd(s, set) { return [sel(byId(SSDS, s.ssd.id)), card2(row('ความจุ', seg(SSD_SIZES.map((v) => [v, v]), s.ssd.size, (v) => set((d) => { d.ssd.size = v; }), 'ความจุ')), tint('ssd', s, set, ['ฮีตซิงก์', 'ลายตัด'])), list('ssd', SSDS, s.ssd.id, (x) => set((d) => { d.ssd.id = x.id; }))]; },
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
export function summary(s, pcOnly = false) {
  const n = (l, id) => { const x = byId(l, id); return `${x.brand} ${x.name}`; }, cl = byId(COOLERS, s.cooler.id), chip = byId(GPU_CHIPS, s.gpu.chip), cd = byId(cardsFor(chip), s.gpu.card), kit = byId(RAM_KITS, s.ram.kit);
  const u = s.setup, desk = !u.on || pcOnly ? [] : [['จอคอม', n(MONITORS, u.monitor) + (u.count === 2 ? ' × 2' : '')], ...(s.kb.on ? [['คีย์บอร์ด', `${n(KEYBOARDS, s.kb.id)} ${LAYOUTS[kbSpec(s).layout].name}`], ['สวิตช์', `${kbSpec(s).sw.brand} ${kbSpec(s).sw.name}`], ['คีย์แคป', kbSpec(s).capset.name]] : []), ['เมาส์', n(MICE, u.mouse)], ['แผ่นรอง', `${n(PADS, u.pad)} ${PAD_SIZES[u.padSize][2]}`], ['โต๊ะ', `${n(DESKS, u.desk)} ${u.deskW / 10} ซม.`]];
  return [['เคส', n(CASES, s.case.id)], ['ซีพียู', n(CPUS, s.cpu.id)], ['เมนบอร์ด', n(BOARDS, s.board.id)], ['แรม', `${n(RAMS, s.ram.id)} ${kit.gb} GB (${kit.id.replace('x', '×')}) ${s.ram.speed}`], ['การ์ดจอ', `${cd.brand} ${chip.name} ${cd.name}`], ['ระบายร้อน', `${cl.brand} ${cl.name}${cl.type !== 'air' ? ` ${s.cooler.size} มม.` : ''}`], ['พัดลม', n(FANS, s.fans.id)], ['เพาเวอร์', `${n(PSUS, s.psu.id)} ${s.psu.watt}W`], ['เอสเอสดี', `${n(SSDS, s.ssd.id)} ${s.ssd.size}`], ...desk];
}
export { mark };
