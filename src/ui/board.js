import { MODES3 } from '../state.js';
import { score, card } from '../score.js';
import { checkName, NAME_MAX } from '../net/names.js';
import * as api from '../net/api.js';
import { h, seg } from './dom.js';

const SORTS = [['like', 'ถูกใจมากสุด'], ['score', 'สเปกแรงสุด'], ['new', 'ล่าสุด']], num = (n) => n.toLocaleString('th-TH'), label = (m) => MODES3.find((x) => x[0] === m)[1];
const ago = (t) => { const m = Math.max(0, (Date.now() - t) / 6e4), f = new Intl.RelativeTimeFormat('th', { numeric: 'auto' }); return m < 60 ? f.format(-Math.round(m), 'minute') : m < 1440 ? f.format(-Math.round(m / 60), 'hour') : f.format(-Math.round(m / 1440), 'day'); };
const swatch = (sw) => h('i', { class: 'sw3' }, sw.map((c) => h('b', { style: { background: c } })));

/* หน้ากระดานอันดับ หน้าโปรไฟล์ และการเผยแพร่ */
export class Board {
  constructor({ get, modal, close, toast, copy, visit, leave, use, summary, icons }) {
    Object.assign(this, { get, modal, close, toast, copy, visit, leave, use, summary, icons, mode: 'pc', sort: 'like', q: '', run: 0, who: null });
    this.tabs = h('div'); this.sorts = h('div'); this.rows = h('ol', { class: 'rows' }); this.more = h('button', { type: 'button', class: 'btn ghost', onclick: () => this.fetch(this.page + 1) }, 'ดูเพิ่ม'); this.note = h('p', { class: 'bnote', role: 'status' }); let t;
    const find = h('input', { type: 'search', placeholder: 'ค้นหาชื่อ', 'aria-label': 'ค้นหาชื่อ', maxlength: String(NAME_MAX), oninput: () => { clearTimeout(t); t = setTimeout(() => { this.q = find.value.trim(); this.fetch(0); }, 300); } });
    this.el = h('dialog', { class: 'board', 'aria-label': 'กระดานอันดับ' }, h('div', { class: 'bin' }, h('header', {}, h('h2', {}, 'กระดานอันดับ'), h('div', {}, h('button', { type: 'button', class: 'btn', onclick: () => this.publish() }, 'เผยแพร่ชุดของฉัน'), h('button', { type: 'button', class: 'x', 'aria-label': 'ปิด', onclick: () => this.el.close() }, icons.x()))), h('div', { class: 'bbar' }, this.tabs, this.sorts, find), this.rows, this.note, this.more, h('p', { class: 'hint' }, 'คะแนนสเปกเป็นค่าประมาณจากชิป แรม และความจุ ไม่ใช่ผลทดสอบจริง')));
    this.side = h('aside', { class: 'prof', 'aria-label': 'โปรไฟล์' });
  }
  open(mode = this.get().mode) { this.mode = mode; if (!this.el.open) this.el.showModal(); this.fetch(0); }
  bar() { this.tabs.replaceChildren(seg(MODES3, this.mode, (v) => { this.mode = v; this.fetch(0); }, 'ประเภทเครื่อง')); this.sorts.replaceChildren(seg(SORTS, this.sort, (v) => { this.sort = v; this.fetch(0); }, 'เรียงตาม')); }
  async fetch(page) {
    const run = ++this.run; this.page = page; this.bar(); this.more.hidden = true; if (!page) this.rows.replaceChildren(...Array.from({ length: 6 }, () => h('li', { class: 'ghostrow' }))); this.note.textContent = '';
    try {
      const d = await api.board(this.mode, this.sort, this.q, page); if (run !== this.run) return; const li = d.items.map((x, i) => this.row(x, page * 20 + i + 1)); if (page) this.rows.append(...li); else this.rows.replaceChildren(...li); this.more.hidden = !d.more;
      if (!page && !li.length) this.note.textContent = this.q ? 'ไม่พบชื่อนี้ ลองพิมพ์แค่ตัวแรกๆ ของชื่อ' : `ยังไม่มีใครเผยแพร่${label(this.mode)} กดเผยแพร่เป็นคนแรกได้เลย`;
    } catch (e) { if (run !== this.run) return; if (!page) this.rows.replaceChildren(); this.note.textContent = e.message; }
  }
  row(x, n) { return h('li', {}, h('button', { type: 'button', onclick: () => this.show(x.name, this.mode) }, h('span', { class: `rk ${n < 4 ? 'top' : ''}` }, String(n)), swatch(x.sw), h('span', { class: 'who' }, h('b', {}, x.name), h('small', {}, ago(x.at))), h('span', { class: 'spec' }, h('b', {}, x.title), h('small', {}, x.lines.join(' · '))), h('span', { class: 'pt' }, h('b', {}, num(x.score)), h('small', {}, 'คะแนน')), h('span', { class: 'lk' }, this.icons.heart(), num(x.likes)))); }
  async show(name, mode) {
    let d; try { d = await api.profile(name); } catch (e) { this.toast(e.message); return false; } const b = d.builds.find((x) => x.mode === mode) || d.builds[0]; if (!b) { this.toast('โปรไฟล์นี้ยังไม่มีชุดที่เผยแพร่'); return false; }
    this.el.close(); this.data = d; this.visit(b.build, d.name); this.paint(b); return true;
  }
  paint(b) {
    const d = this.data, i = card(b.build), go = (m) => { const n = d.builds.find((x) => x.mode === m); this.visit(n.build, d.name); this.paint(n); };
    const lk = h('button', { type: 'button', class: 'btn ghost lkb', 'aria-pressed': String(b.liked), disabled: d.mine, onclick: async () => { lk.disabled = true; try { Object.assign(b, await api.like(d.name, b.mode, !b.liked)); } catch (e) { this.toast(e.message); } if (this.data === d) this.paint(b); } }, this.icons.heart(), h('span', {}, `ถูกใจ ${num(b.likes)}`));
    this.side.replaceChildren(...[h('button', { type: 'button', class: 'lnk', onclick: () => { this.leave(); this.open(b.mode); } }, 'กลับไปกระดานอันดับ'), h('h2', {}, d.name), h('p', { class: 'hint' }, `${num(b.score)} คะแนนสเปก · เผยแพร่ครั้งแรก ${new Date(d.at).toLocaleDateString('th-TH', { dateStyle: 'medium' })}`), d.builds.length > 1 ? seg(d.builds.map((x) => [x.mode, label(x.mode)]), b.mode, go, 'เลือกเครื่องของโปรไฟล์นี้') : null, h('div', { class: 'ptop' }, swatch(i.sw), h('b', {}, i.title)), h('dl', {}, this.summary(b.build).map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])),
      h('div', { class: 'pact' }, lk, h('button', { type: 'button', class: 'btn ghost', onclick: () => this.copy(`${location.origin}${location.pathname}#u=${encodeURIComponent(d.name)}`, 'คัดลอกลิงก์โปรไฟล์แล้ว') }, 'คัดลอกลิงก์'), h('button', { type: 'button', class: 'btn', onclick: () => this.ask('ใช้ชุดนี้แทนของเดิม', 'ชุดที่จัดไว้ในเครื่องนี้จะถูกแทนที่', 'ใช้ชุดนี้', () => this.use(b.build)) }, 'เอาชุดนี้ไปแต่งต่อ'), h('button', { type: 'button', class: 'btn ghost', onclick: () => this.leave() }, 'กลับไปชุดของฉัน'))].filter(Boolean));
    this.side.scrollTop = 0;
  }
  ask(title, text, yes, fn, bad) { this.modal(title, h('p', {}, text), h('button', { type: 'button', class: `btn ${bad ? 'danger' : ''}`, onclick: () => { this.close(); fn(); } }, yes)); }
  /* ปุ่มที่ส่งข้อมูล กันกดซ้ำและบอกข้อผิดพลาดใต้ช่องกรอก */
  form(fields, text, err, send) { const b = h('button', { type: 'submit', class: 'btn' }, text), f = h('form', { class: 'pub', novalidate: true, onsubmit: async (e) => { e.preventDefault(); if (b.disabled) return; b.disabled = true; b.textContent = 'กำลังส่ง'; err.textContent = ''; try { await send(); } catch (x) { err.textContent = x.message; } b.disabled = false; b.textContent = text; } }, fields, err, b); return f; }
  async publish() {
    const s = this.get(); this.modal('เผยแพร่ชุดนี้', h('p', { class: 'hint' }, 'กำลังตรวจโปรไฟล์')); try { this.who = await api.me(); } catch (e) { this.modal('เผยแพร่ชุดนี้', h('p', {}, e.message)); return; }
    const w = this.who, i = card(s), err = h('p', { class: 'err', role: 'alert' }), cnt = h('span', { class: 'cnt' }), hp = h('input', { class: 'hp', type: 'text', name: 'website', tabindex: '-1', autocomplete: 'off', 'aria-hidden': 'true' });
    const inp = h('input', { type: 'text', id: 'pname', autocomplete: 'off', spellcheck: 'false', maxlength: '60', placeholder: 'เช่น สมชาย หรือ Somchai99', oninput: () => { cnt.textContent = `${[...inp.value.trim()].length}/${NAME_MAX}`; const c = checkName(inp.value); err.textContent = [...inp.value.trim()].length > 3 && c.error ? c.error : ''; } }); inp.value = w.name || ''; const up = w.modes.includes(s.mode);
    this.modal(up ? 'อัปเดตชุดที่เผยแพร่' : 'เผยแพร่ชุดนี้', h('div', { class: 'ptop' }, swatch(i.sw), h('span', {}, h('b', {}, i.title), h('small', {}, `${label(s.mode)} · ${i.lines.join(' · ')} · ${num(score(s))} คะแนน`))),
      this.form([h('label', { for: 'pname' }, h('span', {}, 'ชื่อที่แสดง'), cnt), inp, hp, h('p', { class: 'hint' }, 'ยาว 4 ถึง 30 ตัวอักษร ห้ามซ้ำกับคนอื่น ทุกคนจะเห็นชื่อและสเปกนี้ รูปที่คุณอัปโหลดไม่ถูกส่งออก')], up ? 'อัปเดต' : 'เผยแพร่', err, async () => { const c = checkName(inp.value); if (c.error) { inp.focus(); throw new Error(c.error); } const d = await api.publish(c.name, s.mode, s, hp.value, !!w.name); this.done(d, s.mode); }),
      w.name ? h('div', { class: 'mine' }, h('button', { type: 'button', class: 'lnk', onclick: () => { this.close(); this.show(w.name, s.mode); } }, 'ดูโปรไฟล์ของฉัน'), up && w.modes.length > 1 ? h('button', { type: 'button', class: 'lnk', onclick: () => this.wipe(s.mode) }, `ลบ${label(s.mode)}`) : null, h('button', { type: 'button', class: 'lnk', onclick: () => this.wipe() }, 'ลบโปรไฟล์')) : h('div', { class: 'mine' }, h('button', { type: 'button', class: 'lnk', onclick: () => this.restore() }, 'มีโปรไฟล์อยู่แล้ว ใช้รหัสกู้คืน')));
    inp.dispatchEvent(new Event('input')); inp.focus();
  }
  done(d, mode) {
    if (this.el.open) { this.sort = 'new'; this.mode = mode; this.fetch(0); } const see = h('button', { type: 'button', class: 'btn', onclick: () => { this.close(); this.show(d.name, mode); } }, 'ดูโปรไฟล์'); if (!d.code) { this.modal('อัปเดตแล้ว', h('p', {}, `ชุดของ ${d.name} อยู่บนกระดานแล้ว`), see); return; }
    this.modal('เผยแพร่แล้ว', h('p', {}, `ชื่อ ${d.name} เป็นของคุณแล้ว`), h('p', { class: 'hint' }, 'เก็บรหัสนี้ไว้ ใช้แก้โปรไฟล์จากเครื่องอื่นหรือหลังล้างเบราว์เซอร์ รหัสจะแสดงครั้งเดียว'), h('code', { class: 'code' }, d.code), h('button', { type: 'button', class: 'btn ghost', onclick: () => this.copy(d.code, 'คัดลอกรหัสแล้ว') }, 'คัดลอกรหัส'), see);
  }
  restore() { const err = h('p', { class: 'err', role: 'alert' }), inp = h('input', { type: 'text', id: 'pcode', autocomplete: 'off', spellcheck: 'false', maxlength: '60', placeholder: 'XXXXX-XXXXX-XXXXX-XXXXX-XXXXX-XXXXX' }); this.modal('กู้โปรไฟล์', this.form([h('label', { for: 'pcode' }, 'รหัสกู้คืน'), inp, h('p', { class: 'hint' }, 'เครื่องเดิมที่เคยใช้โปรไฟล์นี้จะแก้ไขไม่ได้อีก')], 'กู้คืน', err, async () => { if (inp.value.replace(/[^0-9a-f]/gi, '').length !== 30) throw new Error('รหัสต้องมี 30 ตัว'); const d = await api.recover(inp.value); this.toast(`ยินดีต้อนรับกลับ ${d.name}`); this.publish(); })); inp.focus(); }
  wipe(mode) { this.ask(mode ? `ลบ${label(mode)}` : 'ลบโปรไฟล์', mode ? 'ชุดนี้และยอดถูกใจจะถูกลบถาวร' : 'ชื่อ ชุดทั้งหมด และยอดถูกใจจะถูกลบถาวร กู้คืนไม่ได้', 'ลบถาวร', async () => { try { await api.remove(mode); this.toast('ลบแล้ว'); if (this.el.open) this.fetch(0); } catch (e) { this.toast(e.message); } }, true); }
}
