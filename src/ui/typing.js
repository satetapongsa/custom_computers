import { chars, SOUNDS } from '../data/index.js';
import { REACTS } from '../state.js';
import { h } from './dom.js';

/* โหมดใช้คีย์บอร์ด: กดแป้นจริงแล้วปุ่มในโมเดลยุบตาม มีเสียง และข้อความขึ้นบนจอคอม */
export class Typing {
  constructor({ engine, setup, sound, get, set, exit, icons, own }) {
    Object.assign(this, { engine, setup, sound, get, set, exit, own }); this.on = false; this.esc = 0; this.shift = false; this.caps = false; this.th = false; this.held = new Map(); this.taps = new Set();
    const coarse = matchMedia('(pointer:coarse)').matches;
    this.box = h('textarea', { class: 'typebox', 'aria-label': 'ข้อความที่พิมพ์', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', maxlength: '20000', ...(coarse ? { inputmode: 'none' } : {}), oninput: () => this.show() });
    this.lang = h('button', { type: 'button', title: 'ภาษาเมื่อคลิกปุ่มบนจอ', onclick: () => { this.th = !this.th; this.face(); this.box.focus(); } });
    this.snd = h('select', { 'aria-label': 'เสียงพิมพ์', onchange: (e) => { set((d) => { (own() ? d.lap : d.kb).sound = e.target.value; }); this.apply(); sound.demo(this.demoKeys()); this.box.focus(); } }, [this.auto = h('option', { value: 'auto' }, 'ตามสวิตช์จริง'), h('optgroup', { label: 'เบาแบบโน้ตบุ๊ก' }, SOUNDS.filter((x) => x.lap).map((x) => h('option', { value: x.id }, x.name))), h('optgroup', { label: 'อัดจากสวิตช์จริง' }, SOUNDS.filter((x) => x.real).map((x) => h('option', { value: x.id }, x.name))), h('optgroup', { label: 'เสียงสังเคราะห์' }, SOUNDS.filter((x) => !x.real && !x.lap && x.id !== 'auto').map((x) => h('option', { value: x.id }, x.name)))]);
    this.vol = h('input', { type: 'range', min: '0', max: '1', step: '0.05', 'aria-label': 'ความดัง', oninput: (e) => { set((d) => { d.kb.vol = +e.target.value; }, '', true); sound.setVol(+e.target.value); }, onchange: () => this.box.focus() });
    this.fx = h('select', { 'aria-label': 'ไฟตอนกด', onchange: (e) => { set((d) => { d.kb.react = e.target.value; }); this.box.focus(); } }, REACTS.map(([v, t]) => h('option', { value: v }, t)));
    this.bar = h('div', { class: 'typebar', role: 'toolbar', 'aria-label': 'โหมดใช้คีย์บอร์ด' }, h('label', {}, h('span', {}, 'เสียง'), this.snd), h('label', { class: 'v' }, h('span', {}, 'ดัง'), this.vol), h('label', {}, h('span', {}, 'ไฟ'), this.fx), this.lang, h('button', { type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(this.box.value); this.note('คัดลอกแล้ว'); } catch { this.box.select(); } this.box.focus(); } }, 'คัดลอก'), h('button', { type: 'button', onclick: () => { this.box.value = ''; this.show(); this.box.focus(); } }, 'ล้าง'), h('button', { type: 'button', class: 'x2', onclick: () => exit() }, icons.x, 'ออก'));
    this.el = h('div', { class: 'typing', hidden: true }, this.bar, this.box, this.tip = h('p', { class: 'tip', role: 'status' }));
    addEventListener('keydown', (e) => this.key(e, true), true); addEventListener('keyup', (e) => this.key(e, false), true); addEventListener('blur', () => this.release()); document.addEventListener('visibilitychange', () => { if (document.hidden) this.release(); });
    document.addEventListener('selectionchange', () => { if (this.on && document.activeElement === this.box) this.show(); }); setInterval(() => { if (this.on && !document.hidden) { const p = setup.page; if (!p) return; p.on = performance.now() - this.t < 500 || !p.on; p.draw(p.text, p.at); } }, 530); this.t = 0;
  }
  demoKeys() { const k = this.setup.rig?.sp.keys || []; return ['KeyH', 'KeyE', 'KeyL', 'KeyL', 'KeyO', 'Space'].map((c) => k.find((x) => x.code === c)).filter(Boolean); }
  note(t) { this.tip.textContent = t; clearTimeout(this.nt); this.nt = setTimeout(() => { this.tip.textContent = ''; }, 2600); }
  face() { this.lang.textContent = this.th ? 'ไทย' : 'EN'; }
  apply() { const q = this.get().kb, o = this.own(); this.auto.textContent = o ? 'ตามเครื่อง' : 'ตามสวิตช์จริง'; this.snd.value = o ? this.get().lap.sound : q.sound; this.vol.value = q.vol; this.fx.value = q.react; this.face(); }
  open() { this.on = true; this.el.hidden = false; this.sound.start(); this.apply(); this.setup.typing(true); this.engine.lockTyping(true); this.show(); this.box.focus({ preventScroll: true }); this.note('พิมพ์บนแป้นจริงได้เลย หรือคลิกปุ่มบนจอ กด Esc สองครั้งเพื่อออก'); }
  close() { this.release(); this.on = false; this.el.hidden = true; this.box.blur(); this.setup.typing(false); this.engine.lockTyping(false); }
  show() { const p = this.setup.page; if (!p) return; this.t = performance.now(); p.on = true; p.accent = getComputedStyle(document.documentElement).getPropertyValue('--live').trim() || '#35c9ff'; p.draw(this.box.value, this.box.selectionStart ?? this.box.value.length); }
  hit(i, down) { const r = this.setup.rig; if (!r || !r.set(i, down)) return; const k = r.sp.keys[i]; this.sound.play(down, k, (k.x + k.w / 2) / r.sp.L.w); }
  release() { this.setup.rig?.up(); this.held.clear(); this.shift = false; }
  key(e, down) {
    if (!this.on || document.querySelector('dialog[open]')) return; const r = this.setup.rig, c = e.code; if (!r || !c) return; const ctl = document.activeElement !== this.box && this.bar.contains(document.activeElement); if (ctl && ['Tab', 'Enter', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c)) return;
    const caps = e.getModifierState?.('CapsLock'); if (caps !== undefined) this.lamp(caps); const i = r.find(c);
    if (!down) { const j = this.held.get(c) ?? i; if (!this.held.has(c) && c === 'PrintScreen') { this.hit(j, true); setTimeout(() => this.hit(j, false), 70); } else this.hit(j, false); this.held.delete(c); if (/^(Alt|F10)/.test(c)) e.preventDefault(); return; }
    if (document.activeElement !== this.box) this.box.focus({ preventScroll: true });
    if (!e.repeat) { this.held.set(c, i); this.hit(i, true); }
    // กันปุ่มที่เบราว์เซอร์แย่งไปใช้ แต่ปล่อยคีย์ลัดคัดลอกและรีเฟรชไว้
    if (c === 'Tab') { e.preventDefault(); this.insert('    '); } else if (/^Alt/.test(c) || (/^F([1-4]|[6-9]|10)$/.test(c)) || c === 'ContextMenu') e.preventDefault(); else if (c === 'Escape' && !e.repeat) { e.preventDefault(); const n = performance.now(); if (n - this.esc < 650) this.exit(); else { this.esc = n; this.note('กด Esc อีกครั้งเพื่อออก'); } }
  }
  lamp(v) { this.caps = v; const r = this.setup.rig; if (r) r.lamp.material.color.set(v ? '#9dffb8' : '#111').multiplyScalar(v ? 1.8 : 1); }
  insert(t) { const b = this.box; b.setRangeText(t, b.selectionStart, b.selectionEnd, 'end'); this.show(); }
  /* คลิกหรือแตะปุ่มบนโมเดลแทนแป้นจริง */
  tap(k, id) {
    const r = this.setup.rig, i = r.map.get(k.code), b = this.box, a = b.selectionStart, z = b.selectionEnd, c = k.code; this.sound.start(); this.taps.add(id); this.hit(i, true); const up = () => { this.taps.delete(id); this.hit(i, false); }; this.tapUp = up; b.focus({ preventScroll: true });
    if (/^Shift/.test(c)) { this.shift = !this.shift; this.note(this.shift ? 'ชิฟต์ค้างไว้หนึ่งตัว' : ''); return; } if (c === 'CapsLock') { this.lamp(!this.caps); return; } if (c === 'Backquote' && !this.shift) { this.th = !this.th; this.face(); this.note(this.th ? 'พิมพ์ไทย' : 'พิมพ์อังกฤษ'); return; }
    const ch = chars(c), move = (p) => { b.setSelectionRange(p, p); this.show(); }; if (ch) { const letter = /^Key/.test(c); let up2 = this.shift; if (letter && this.caps && !this.th) up2 = !up2; this.insert(this.th && ch[2] ? ch[2 + up2] : ch[+up2] || ch[0]); this.shift = false; } else if (/Enter/.test(c)) this.insert('\n'); else if (c === 'Tab') this.insert('    '); else if (c === 'Backspace') { if (a === z && a) b.setSelectionRange(a - ([...b.value.slice(0, a)].at(-1).length), z); this.insert(''); } else if (c === 'Delete') { if (a === z) b.setSelectionRange(a, z + 1); this.insert(''); } else if (c === 'ArrowLeft') move(Math.max(0, a - 1)); else if (c === 'ArrowRight') move(z + 1); else if (c === 'Home') move(b.value.lastIndexOf('\n', a - 1) + 1); else if (c === 'End') { const n = b.value.indexOf('\n', z); move(n < 0 ? b.value.length : n); }
  }
}
