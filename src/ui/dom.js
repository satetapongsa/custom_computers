/* สร้างอิลิเมนต์ ข้อความทั้งหมดผ่าน textContent จึงไม่มีช่องให้แทรกโค้ด */
export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const k in props) { const v = props[k]; if (v === null || v === undefined || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (k === 'style') for (const s in v) e.style.setProperty(s, v[s]); else if (k in e && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
  e.append(...kids.flat(9).filter((x) => x !== null && x !== undefined && x !== false)); return e;
}
export const seg = (opts, cur, on, label) => h('div', { class: 'seg', role: 'radiogroup', 'aria-label': label }, opts.map(([v, t, dis]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(v === cur), disabled: !!dis, onclick: () => on(v) }, t)));
export const row = (label, ...c) => h('div', { class: 'row' }, h('span', { class: 'lb' }, label), h('div', { class: 'ct' }, c));
export const toggle = (label, val, on) => h('button', { type: 'button', class: 'tg', role: 'switch', 'aria-checked': String(!!val), onclick: () => on(!val) }, h('span', {}, label), h('i'));
export function slider(label, min, max, step, val, fmt, on) { const o = h('output', {}, fmt(val)); const i = h('input', { type: 'range', min: String(min), max: String(max), step: String(step), 'aria-label': label, oninput: () => { o.textContent = fmt(+i.value); fill(); on(+i.value); } }); i.value = val; const fill = () => i.style.setProperty('--p', `${(i.value - min) / (max - min) * 100}%`); fill(); return h('label', { class: 'sl' }, h('span', {}, label, o), i); }
export function color(label, val, on) { let t; const s = h('i', { style: { background: val } }); const i = h('input', { type: 'color', 'aria-label': label, oninput: () => { s.style.setProperty('background', i.value); clearTimeout(t); t = setTimeout(() => on(i.value), 60); } }); i.value = val; return h('label', { class: 'col' }, s, i, h('span', {}, label)); }
