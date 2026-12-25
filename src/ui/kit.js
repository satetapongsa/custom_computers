import { MODES } from '../core/led.js';
import { zoneOf } from '../state.js';
import { h, row, toggle, slider, color } from './dom.js';

/* สถานะของเมนูที่ไม่ต้องบันทึก */
export const mem = { brand: {}, q: {} };
/* รายการสินค้าพร้อมค้นหาและกรองแบรนด์ */
export function list(key, items, cur, onPick, { group = (x) => x.brand, note = () => '', sub = (x) => x.spec, title = (x) => x.name, swatch } = {}) {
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
export const card2 = (...c) => h('section', { class: 'opts' }, c);
export const one = (label, name, val, orig, on) => row(label, h('div', { class: 'cols' }, color(name, val || orig, on), val ? h('button', { type: 'button', class: 'lnk', onclick: () => on('') }, 'สีเดิม') : null));
/* แผงตั้งไฟของหนึ่งโซน ใช้ทั้งหน้าไฟ RGB และหน้าแป้นโน้ตบุ๊ก */
export function lightCard(s, set, z) {
  const cur = z === 'all' ? s.rgb.all : zoneOf(s, z), m = MODES.find((x) => x.id === cur.mode), ed = (f, live) => set((d) => { if (z === 'all') f(d.rgb.all); else { d.rgb.zones[z] ||= { ...zoneOf(d, z) }; f(d.rgb.zones[z]); } }, '', live);
  const pal = [['#00d5ff', '#ff2bd6'], ['#ff1a24', '#5a0008'], ['#7c3aff', '#00e5ff'], ['#ffb52e', '#fff1c9'], ['#39ff88', '#0066ff'], ['#ff7ac8', '#9fd8ec'], ['#ffffff', '#6ea8ff'], ['#ff5a1f', '#ffd21f']];
  return card2(toggle('เปิดไฟ', cur.on, (v) => ed((q) => { q.on = v; })), h('div', { class: 'modes', role: 'radiogroup', 'aria-label': 'รูปแบบไฟ' }, MODES.map((x) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(x.id === cur.mode), onclick: () => ed((q) => { q.mode = x.id; }) }, h('i', { class: `fx fx-${x.id}`, style: { '--a': cur.a, '--b': cur.b } }), h('span', {}, x.name)))),
        m.colors ? [row(m.colors === 2 ? 'สองสี' : 'สี', h('div', { class: 'cols' }, color('สีหลัก', cur.a, (v) => ed((q) => { q.a = v; }, true)), m.colors === 2 ? color('สีรอง', cur.b, (v) => ed((q) => { q.b = v; }, true)) : null)), h('div', { class: 'pairs' }, pal.map(([a, b]) => h('button', { type: 'button', 'aria-label': `คู่สี ${a} ${b}`, 'aria-pressed': String(a === cur.a && b === cur.b), style: { background: `linear-gradient(90deg, ${a}, ${b})` }, onclick: () => ed((q) => { q.a = a; q.b = b; }) })))] : null,
        slider('ความเร็วไฟ', 0, 3, 0.05, cur.speed, (v) => `${v.toFixed(2)}×`, (v) => ed((q) => { q.speed = v; }, true)), slider('ความสว่าง', 0, 1.6, 0.05, cur.bright, (v) => `${Math.round(v * 100)}%`, (v) => ed((q) => { q.bright = v; }, true)));
}
