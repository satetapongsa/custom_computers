import { createElement as icon, Search, Wifi, Volume2, BatteryFull, Power, RotateCw, Minus, Square, Copy, X, User } from 'lucide';
import { h } from '../ui/dom.js';
import { URLS } from './icons.js';
import { drawWall, clock, DESK, TASK } from './wall.js';
import { APPS, NAMES } from './apps.js';
import './os.css';

export const ic = (I, s = 16) => { const e = icon(I, { width: s, height: s, 'stroke-width': 1.7 }); e.setAttribute('aria-hidden', 'true'); return e; };
export const pic = (k, s = 24) => h('img', { src: URLS[k], alt: '', width: String(s), height: String(s), draggable: 'false' });
const BAR = 48, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* เดสก์ท็อปจำลอง: จัดการหน้าต่าง แถบงาน เมนูเริ่ม และเมนูคลิกขวา */
export class Desktop {
  constructor({ files, spec, exit, onLook }) {
    Object.assign(this, { files, spec, exit, onLook }); this.on = false; this.wins = []; this.z = 1; this.booted = false; this.picked = '';
    this.wall = h('canvas', { class: 'os-wall' }); this.icons = h('div', { class: 'os-icons' }); this.layer = h('div', { class: 'os-wins' }); this.ghost = h('div', { class: 'os-ghost', hidden: true });
    this.start = h('div', { class: 'os-start', hidden: true, role: 'dialog', 'aria-label': 'เมนูเริ่ม' }); this.menu = h('div', { class: 'os-menu', hidden: true, role: 'menu' }); this.note = h('div', { class: 'os-say', role: 'status', 'aria-live': 'polite' });
    this.tasks = h('div', { class: 'os-tasks' }); this.time = h('div', { class: 'os-time' }); this.tray = h('div', { class: 'os-tray' }); this.bar = h('div', { class: 'os-bar', oncontextmenu: (e) => { e.stopPropagation(); this.popup(e, [['Task Manager', () => this.open('task')], ['Settings', () => this.open('set')]]); } }, this.tasks, this.tray);
    this.boot = h('div', { class: 'os-boot', hidden: true }, pic('start', 84), h('i', { class: 'os-spin' }));
    this.el = h('div', { class: 'os', hidden: true, onpointerdown: (e) => this.dismiss(e), oncontextmenu: (e) => { e.preventDefault(); if (e.target === this.icons || e.target === this.wall) this.deskMenu(e); } }, this.wall, this.icons, this.layer, this.ghost, this.start, this.menu, this.bar, this.note, this.boot);
    this.top = h('div', { class: 'os-top', hidden: true }, this.name = h('span'), h('button', { type: 'button', onclick: () => exit() }, ic(X), 'ออกจากคอม'));
    this.el.addEventListener('keydown', (e) => { if (e.key === 'Escape' && (!this.start.hidden || !this.menu.hidden)) { e.stopPropagation(); this.hide(); } });
    addEventListener('pagehide', () => this.flush()); addEventListener('storage', (e) => { if (e.key === 'pc3d-files' || e.key === null) { files.load(); this.look(); this.changed(); } });
  }
  get small() { return this.w < 700; }
  show(rect) {
    this.on = true; const old = JSON.stringify(this.S); this.S = this.spec(); if (old && old !== JSON.stringify(this.S)) for (const w of [...this.wins]) this.shut(w, w.flush?.() !== false); this.el.hidden = this.top.hidden = false; this.name.textContent = this.S.name; this.place(rect); this.look(); this.drawTasks(); this.drawTray(); this.drawIcons(); requestAnimationFrame(() => this.el.classList.add('in'));
    if (!this.booted) this.reboot(); clearInterval(this.iv); this.iv = setInterval(() => { if (document.hidden) return; this.drawTray(); for (const w of this.wins) w.tick?.(); }, 1000);
  }
  close() { this.flush(); this.on = false; clearInterval(this.iv); this.hide(); this.el.classList.remove('in'); this.el.hidden = this.top.hidden = true; }
  flush() { for (const w of this.wins) w.flush?.(); }
  reboot() { this.booted = true; this.hide(); for (const w of [...this.wins]) this.shut(w); if (this.wins.length) return; this.boot.hidden = false; clearTimeout(this.bt); this.bt = setTimeout(() => { this.boot.hidden = true; }, 1300); }
  place(r) {
    this.w = r.w; this.h = r.h; for (const [k, v] of [['left', r.x], ['top', r.y], ['width', r.w], ['height', r.h]]) this.el.style[k] = `${v}px`; this.el.classList.toggle('small', this.small); this.el.classList.toggle('full', !!r.full); this.paint(); for (const w of this.wins) this.fit(w);
  }
  paint() { const k = Math.min(2, devicePixelRatio || 1), c = this.wall, W = Math.round(this.w * k), H = Math.round(this.h * k), key = [W, H, this.files.prefs.wall].join(); if (key === this.wk || !W) return; this.wk = key; c.width = W; c.height = H; drawWall(c.getContext('2d'), W, H, this.files.prefs.wall); }
  look() { this.el.classList.toggle('dark', this.files.prefs.dark); this.paint(); }
  setLook(p) { this.files.setPrefs(p); this.look(); this.onLook(); for (const w of this.wins) w.refresh?.(); }
  /* เรียกทุกครั้งที่ไฟล์เปลี่ยน */
  changed() { this.drawIcons(); for (const w of this.wins) w.refresh?.(); this.onLook(); }
  say(t) { const e = h('div', {}, t); this.note.replaceChildren(e); clearTimeout(this.nt); this.nt = setTimeout(() => e.remove(), 3500); }
  /* ผลจากระบบไฟล์: ถ้ามีข้อผิดพลาดให้บอกผู้ใช้ */
  did(r) { if (r?.err) { this.say(r.err); return null; } this.changed(); return r?.node; }
  hide() { this.start.hidden = this.menu.hidden = true; this.tasks.firstChild?.setAttribute('aria-expanded', 'false'); }
  dismiss(e) { if (!this.menu.contains(e.target)) this.menu.hidden = true; if (!this.start.contains(e.target) && !e.target.closest('[data-app=start]')) { this.start.hidden = true; this.tasks.firstChild?.setAttribute('aria-expanded', 'false'); } if (e.target === this.icons) { this.picked = ''; this.drawIcons(); } }

  /* ไอคอนบนเดสก์ท็อป */
  drawIcons() {
    const own = this.files.children('desktop'), one = (id, name, img, run, n) => this.item(h('button', { type: 'button', class: 'os-ico', 'aria-pressed': String(this.picked === id) }, pic(img, 44), h('span', {}, name)), { pick: () => { this.picked = id; this.icons.querySelectorAll('[aria-pressed=true]').forEach((b) => b.setAttribute('aria-pressed', 'false')); }, on: () => this.picked === id, run, menu: (e) => this.popup(e, n ? this.fileMenu(n, () => this.askName(n)) : [['เปิด', run]]) });
    this.icons.replaceChildren(...DESK.map(([k, t]) => one(k, t, k === 'bin' && this.files.children('bin').length ? 'binfull' : k, () => (k === 'pc' || k === 'bin' ? this.open('files', k) : this.open(k)))), ...own.map((n) => one(n.id, n.name, n.dir ? 'folder' : 'note', () => this.openNode(n.id), n)));
  }
  /* เมาส์: คลิกเลือก ดับเบิลคลิกเปิด  นิ้ว: แตะเลือก แตะซ้ำเปิด  แป้นพิมพ์: Enter เปิด */
  item(b, { pick, on, run, menu, del, ren }) {
    b.addEventListener('click', (e) => { const go = e.detail === 0 || (e.pointerType === 'touch' && on()); pick(); b.setAttribute('aria-pressed', 'true'); if (go) run(); }); b.addEventListener('dblclick', () => { if (b.isConnected) run(); });
    b.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); pick(); b.setAttribute('aria-pressed', 'true'); menu(e); }); b.addEventListener('keydown', (e) => { if (e.key === 'Delete' && del) { e.preventDefault(); del(); } if (e.key === 'F2' && ren) { e.preventDefault(); ren(); } }); return b;
  }
  openNode(id) { const n = this.files.get(id); if (!n) return; if (n.dir) this.open('files', id); else this.open('notepad', id); }
  make(parent, dir, then) { const n = this.did(this.files.add(parent, dir)); if (n) then ? then(n) : this.askName(n); }
  drop(n) { this.files.remove(n.id); this.changed(); this.say(`ย้าย "${n.name}" ไปถังขยะแล้ว`); }
  fileMenu(n, ren) { return this.files.inBin(n.id) ? [...(n.parent === 'bin' ? [['กู้คืน', () => { this.files.restore(n.id); this.changed(); }]] : []), ['ลบถาวร', () => this.purge(n)]] : [['เปิด', () => this.openNode(n.id)], ...(n.sys ? [] : [['เปลี่ยนชื่อ', ren], ['ลบ', () => this.drop(n)]])]; }
  purge(n) { this.ask(n ? `ลบ "${n.name}" ถาวรหรือไม่ กู้คืนไม่ได้` : 'ล้างถังขยะทั้งหมดหรือไม่ กู้คืนไม่ได้', 'ลบถาวร', () => { this.files.purge(n ? n.id : 'bin'); this.changed(); }); }
  deskMenu(e) { this.popup(e, [['โฟลเดอร์ใหม่', () => this.make('desktop', true)], ['โน้ตใหม่', () => this.make('desktop', false)], ['เปลี่ยนพื้นหลัง', () => this.open('set', 'look')], ['Task Manager', () => this.open('task')]]); }
  popup(e, list) {
    e.preventDefault(); const r = this.el.getBoundingClientRect(), b = e.target.getBoundingClientRect(), x = e.clientX || b.left + 20, y = e.clientY || b.bottom; this.start.hidden = true; this.menu.replaceChildren(...list.map(([t, f]) => h('button', { type: 'button', role: 'menuitem', onclick: () => { this.menu.hidden = true; f(); } }, t))); this.menu.hidden = false;
    this.menu.style.left = `${clamp(x - r.left, 4, this.w - this.menu.offsetWidth - 4)}px`; this.menu.style.top = `${clamp(y - r.top, 4, this.h - this.menu.offsetHeight - 4)}px`; this.menu.firstChild?.focus({ preventScroll: true });
  }
  /* กล่องถามในจอ */
  dialog(text, ok, run, input) {
    const back = document.activeElement, end = () => { box.remove(); back?.isConnected && back.focus?.({ preventScroll: true }); }, go = () => { end(); run(input?.value); }; const box = h('div', { class: 'os-ask', role: 'alertdialog', 'aria-label': text, onkeydown: (e) => { if (e.key === 'Escape') { e.stopPropagation(); end(); } if (e.key === 'Enter' && e.target === input && !e.isComposing) go(); } }, h('div', {}, h('p', {}, text), input || null, h('div', { class: 'os-row' }, h('button', { type: 'button', class: 'os-btn hot', onclick: go }, ok), h('button', { type: 'button', class: 'os-btn', onclick: end }, 'ยกเลิก'))));
    this.el.append(box); if (input) { input.focus(); const i = input.value.search(/\.txt$/i); input.setSelectionRange(0, i < 0 ? input.value.length : i); } else box.querySelector('button').focus();
  }
  ask(t, ok, run) { this.dialog(t, ok, run); }
  askName(n) { const i = h('input', { type: 'text', maxlength: '60', 'aria-label': 'ชื่อใหม่', spellcheck: 'false', autocomplete: 'off' }); i.value = n.name; this.dialog('ตั้งชื่อ', 'ตกลง', (v) => { if (v !== n.name) this.did(this.files.rename(n.id, v)); }, i); }

  /* แถบงานและเมนูเริ่ม */
  drawTasks() {
    const f = document.activeElement?.dataset?.app; this.tasks.replaceChildren(...TASK.map((k) => { const w = this.wins.filter((x) => x.app === k), top = w.some((x) => x === this.top1()); return h('button', { type: 'button', 'data-app': k, title: k === 'start' ? 'เริ่ม' : NAMES[k], 'aria-label': k === 'start' ? 'เริ่ม' : NAMES[k], class: [w.length && 'run', top && 'top'].filter(Boolean).join(' '), 'aria-expanded': k === 'start' ? String(!this.start.hidden) : null, onclick: () => (k === 'start' ? this.toggleStart() : this.tapTask(k)) }, pic(k, 26)); })); if (f && this.tasks.contains(document.activeElement) === false) this.tasks.querySelector(`[data-app=${f}]`)?.focus({ preventScroll: true });
  }
  tapTask(k) { this.hide(); const w = this.wins.filter((x) => x.app === k).sort((a, b) => b.z - a.z); if (!w.length) this.open(k); else if (w[0] === this.top1()) this.min(w[0]); else this.focus(w[0]); }
  drawTray() { const [a, b] = clock(), t = a + b + this.S.lap; if (t === this.tk) return; this.tk = t; this.time.replaceChildren(h('span', {}, a), h('span', {}, b)); this.tray.replaceChildren(ic(Wifi), ic(Volume2), this.S.lap ? ic(BatteryFull, 18) : '', this.time); }
  toggleStart() {
    if (!this.start.hidden) { this.hide(); return; } this.menu.hidden = true; const apps = Object.keys(NAMES).map((k) => [NAMES[k], k, () => this.open(k)]).concat([['This PC', 'pc', () => this.open('files', 'pc')], ['Recycle Bin', 'bin', () => this.open('files', 'bin')]]), grid = h('div', { class: 'os-pins' }), rec = h('div', { class: 'os-rec' });
    const run = (f) => () => { this.hide(); f(); }, draw = (q = '') => { const s = q.trim().toLowerCase(), hit = apps.filter(([t]) => t.toLowerCase().includes(s)), files = s ? [...this.files.nodes.values()].filter((n) => !this.files.inBin(n.id) && n.name.toLowerCase().includes(s)).slice(0, 6) : this.files.recent(4); grid.replaceChildren(...hit.map(([t, k, f]) => h('button', { type: 'button', onclick: run(f) }, pic(k, 34), h('span', {}, t)))); rec.replaceChildren(...files.map((n) => h('button', { type: 'button', onclick: run(() => this.openNode(n.id)) }, pic(n.dir ? 'folder' : 'note', 28), h('span', {}, n.name)))); if (!files.length) rec.append(h('p', {}, s ? (hit.length ? '' : 'ไม่พบรายการนี้') : 'โน้ตที่เขียนล่าสุดจะขึ้นตรงนี้')); lab.textContent = s ? 'ไฟล์' : 'ล่าสุด'; };
    const q = h('input', { type: 'text', placeholder: 'ค้นหาแอปและไฟล์', 'aria-label': 'ค้นหาแอปและไฟล์', maxlength: '60', oninput: () => draw(q.value), onkeydown: (e) => { if (e.key === 'Enter' && !e.isComposing) (grid.querySelector('button') || rec.querySelector('button'))?.click(); } }), lab = h('h4', {}, 'ล่าสุด');
    this.start.replaceChildren(h('label', { class: 'os-find' }, ic(Search), q), h('h4', {}, 'แอป'), grid, lab, rec, h('footer', {}, h('span', {}, ic(User, 18), 'User'), h('div', {}, h('button', { type: 'button', title: 'รีสตาร์ต', 'aria-label': 'รีสตาร์ต', onclick: () => this.reboot() }, ic(RotateCw, 18)), h('button', { type: 'button', title: 'ออกจากคอม', 'aria-label': 'ออกจากคอม', onclick: () => this.exit() }, ic(Power, 18))))); draw(); this.start.hidden = false; this.tasks.firstChild.setAttribute('aria-expanded', 'true'); if (!this.small) q.focus({ preventScroll: true });
  }

  /* หน้าต่าง */
  top1() { return this.wins.filter((w) => !w.mini).sort((a, b) => b.z - a.z)[0]; }
  open(app, arg) {
    const same = this.wins.find((w) => w.app === app && (app === 'task' || app === 'set' || (app === 'notepad' && arg && w.file === arg))); if (same) { if (arg) same.goto?.(arg); this.focus(same); return same; }
    if (this.wins.length >= 12) { this.say('เปิดหน้าต่างได้พร้อมกัน 12 บาน ปิดบางบานก่อน'); return null; }
    const w = { app, title: NAMES[app], mini: false, max: false, el: null }, [W, H] = { files: [900, 560], edge: [980, 620], notepad: [640, 460], task: [820, 560], set: [900, 580] }[app], n = this.wins.length % 6; w.w = Math.min(W, this.w - 40); w.h = Math.min(H, this.h - BAR - 24); w.x = clamp((this.w - w.w) / 2 + (n - 1) * 26, 0, this.w - w.w); w.y = clamp((this.h - BAR - w.h) / 2 + (n - 1) * 22, 0, this.h - BAR - w.h);
    w.cap = h('span', { class: 'os-cap' }); w.big = h('button', { type: 'button', 'aria-label': 'ขยายเต็มจอ', onclick: () => this.maxi(w) }); w.head = h('header', { ondblclick: (e) => { if (!e.target.closest('button') && !this.small) this.maxi(w); } }, w.pic = pic(app, 17), w.cap, h('div', { class: 'os-ctl' }, h('button', { type: 'button', 'aria-label': 'ย่อ', onclick: () => this.min(w) }, ic(Minus, 15)), w.big, h('button', { type: 'button', class: 'cl', 'aria-label': 'ปิด', onclick: () => this.shut(w) }, ic(X, 16)))); w.body = h('div', { class: 'os-body' });
    w.el = h('section', { class: `os-win a-${app}`, role: 'dialog', tabindex: '-1', onpointerdown: () => this.focus(w, false) }, w.head, w.body, ['e', 's', 'se'].map((d) => { const g = h('i', { class: `rz ${d}` }); this.drag(g, w, d); return g; })); this.drag(w.head, w, ''); w.name = (t, k) => { w.title = t; w.cap.textContent = t; w.el.setAttribute('aria-label', t); if (k) w.pic.src = URLS[k]; };
    w.name(NAMES[app]); this.wins.push(w); this.layer.append(w.el); APPS[app](this, w, arg); this.fit(w); this.focus(w); return w;
  }
  fit(w) {
    const full = w.max || this.small, H = this.h - BAR; if (full && !w.half) Object.assign(w.el.style, { left: '0px', top: '0px', width: `${this.w}px`, height: `${H}px` }); else if (w.half && !this.small) Object.assign(w.el.style, { left: `${w.half > 0 ? this.w / 2 : 0}px`, top: '0px', width: `${this.w / 2}px`, height: `${H}px` });
    else { w.w = Math.min(w.w, this.w); w.h = Math.min(w.h, H); w.x = clamp(w.x, 60 - w.w, this.w - 60); w.y = clamp(w.y, 0, H - 32); Object.assign(w.el.style, { left: `${w.x}px`, top: `${w.y}px`, width: `${w.w}px`, height: `${w.h}px` }); }
    w.el.classList.toggle('max', full); w.big.replaceChildren(ic(full ? Copy : Square, 13)); w.big.setAttribute('aria-label', full ? 'คืนขนาดเดิม' : 'ขยายเต็มจอ'); w.size?.();
  }
  maxi(w) { w.max = !(w.max || w.half); w.half = 0; this.fit(w); }
  min(w) { w.mini = true; w.el.hidden = true; this.focus(this.top1()); }
  focus(w, move = true) { if (w) { if (w.mini) { w.mini = false; w.el.hidden = false; w.refresh?.(); } w.z = ++this.z; w.el.style.zIndex = w.z; } for (const x of this.wins) x.el.classList.toggle('act', x === w); if (w && move && !w.el.contains(document.activeElement)) (w.first || w.el).focus({ preventScroll: true }); this.drawTasks(); }
  shut(w, force = false) { if (!force && w.flush?.() === false) { this.ask('โน้ตนี้ยังบันทึกไม่ได้ จะปิดโดยไม่บันทึกหรือไม่', 'ปิดโดยไม่บันทึก', () => this.shut(w, true)); return; } this.wins = this.wins.filter((x) => x !== w); w.el.remove(); this.focus(this.top1()); }
  /* ลากย้ายหรือปรับขนาด ชนขอบบนขยายเต็มจอ ชนขอบข้างแบ่งครึ่ง */
  drag(el, w, dir) {
    el.addEventListener('pointerdown', (e) => {
      if (e.button || this.small || e.target.closest('button,input')) return; const b = this.el.getBoundingClientRect(); let x0 = e.clientX, y0 = e.clientY, s = null, snap = ''; el.setPointerCapture(e.pointerId);
      const mv = (q) => {
        const dx = q.clientX - x0, dy = q.clientY - y0; if (!s) { if (Math.hypot(dx, dy) < 4) return; if (w.max || w.half) { const r = w.el.getBoundingClientRect(); if (dir) { w.x = r.left - b.left; w.y = r.top - b.top; w.w = r.width; w.h = r.height; } else { w.x = x0 - b.left - w.w * (x0 - r.left) / r.width; w.y = r.top - b.top; } w.max = false; w.half = 0; } s = { x: w.x, y: w.y, w: w.w, h: w.h }; }
        if (dir) { if (dir.includes('e')) w.w = clamp(s.w + dx, 320, this.w - w.x); if (dir.includes('s')) w.h = clamp(s.h + dy, 220, this.h - BAR - w.y); } else { w.x = s.x + dx; w.y = s.y + dy; const px = q.clientX - b.left, py = q.clientY - b.top; snap = py < 6 ? 'max' : px < 6 ? 'l' : px > this.w - 6 ? 'r' : ''; this.ghost.hidden = !snap; this.ghost.className = `os-ghost ${snap}`; } this.fit(w);
      }, up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); this.ghost.hidden = true; if (snap && s) { w.x = s.x; w.y = s.y; w.max = snap === 'max'; w.half = { l: -1, r: 1 }[snap] || 0; this.fit(w); } };
      el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    });
  }
}
