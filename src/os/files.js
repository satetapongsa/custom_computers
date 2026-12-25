/* ระบบไฟล์จำลองของคอมในจอ เก็บใน localStorage ของเบราว์เซอร์เท่านั้น ไม่มีการส่งขึ้นเซิร์ฟเวอร์ */
export const KEY = 'pc3d-files';
export const MAX = { nodes: 300, name: 60, text: 20000, total: 1500000, depth: 10 };
/* โฟลเดอร์ของระบบ แก้ชื่อหรือลบไม่ได้ */
export const FIXED = {
  desktop: ['Desktop', 'me'], downloads: ['Downloads', 'me'], documents: ['Documents', 'me'], pictures: ['Pictures', 'me'], music: ['Music', 'me'], videos: ['Videos', 'me'],
  c: ['C:', 'pc'], pf: ['Program Files', 'c'], pf86: ['Program Files (x86)', 'c'], users: ['Users', 'c'], windows: ['Windows', 'c'], me: ['User', 'users'], bin: ['Recycle Bin', ''], pc: ['This PC', ''],
};
export const HOME = ['desktop', 'downloads', 'documents', 'pictures', 'music', 'videos'];
/* ที่ที่สร้างของใหม่ไม่ได้ */
const LOCKED = new Set(['pc', 'bin', 'users', 'windows', 'pf', 'pf86']);
const isFixed = (id) => Object.hasOwn(FIXED, id);
/* ตัดอักขระควบคุม อักขระสลับทิศข้อความ และอักขระที่ Windows ห้ามใช้ในชื่อไฟล์ */
export const cleanName = (t) => [...String(t ?? '').normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff\\/:*?"<>|]/g, '').replace(/\s+/g, ' ').trim()].slice(0, MAX.name).join('').replace(/[. ]+$/, '');
const cleanText = (t) => (typeof t === 'string' ? t.replace(/\r\n?/g, '\n').replace(/\u0000/g, '').slice(0, MAX.text) : '');
const DEF = { dark: false, wall: 'bloom' };
export const WALLS = [['bloom', 'กลีบสีฟ้า'], ['night', 'กลีบกลางคืน'], ['sunset', 'ทิวเขายามเย็น'], ['flow', 'ริ้วสีม่วง']];
const cleanPrefs = (p) => ({ dark: p?.dark === true, wall: WALLS.some(([k]) => k === p?.wall) ? p.wall : DEF.wall });

export class Files {
  constructor(store) { this.store = store; this.nodes = new Map(); this.prefs = { ...DEF }; this.load(); }
  load() { let d = null; try { const t = this.store?.getItem(KEY); if (t && t.length < MAX.total * 2) d = JSON.parse(t); } catch { /* ข้อมูลเสีย เริ่มใหม่ */ } this.read(d); }
  /* ข้อมูลที่อ่านกลับมาอาจถูกแก้ จึงตรวจทุกช่องและทิ้งรายการที่ผูกกันผิด */
  read(d) {
    this.nodes = new Map(); this.prefs = cleanPrefs(d?.prefs); const list = Array.isArray(d?.nodes) ? d.nodes.slice(0, MAX.nodes) : [], raw = new Map();
    for (const n of list) { if (!n || typeof n !== 'object' || typeof n.id !== 'string' || !/^n[0-9a-z]{1,12}$/.test(n.id) || raw.has(n.id)) continue; const name = cleanName(n.name); if (!name) continue; raw.set(n.id, { id: n.id, name, dir: n.dir === true, parent: String(n.parent), from: typeof n.from === 'string' ? n.from : '', text: n.dir === true ? '' : cleanText(n.text), at: Number.isFinite(n.at) && n.at > 0 && n.at < 8e15 ? n.at : 0 }); }
    for (const n of raw.values()) { let p = n.parent, i = 0; while (raw.has(p) && raw.get(p).dir && i++ < MAX.nodes) p = raw.get(p).parent; if (isFixed(p) && (p === 'bin' || !LOCKED.has(p))) this.nodes.set(n.id, n); }
  }
  save() { try { this.store?.setItem(KEY, JSON.stringify({ v: 1, prefs: this.prefs, nodes: [...this.nodes.values()] })); return true; } catch { return false; } }
  setPrefs(p) { this.prefs = cleanPrefs({ ...this.prefs, ...p }); return this.save(); }
  get(id) { return this.nodes.get(id) || (isFixed(id) ? { id, name: FIXED[id][0], parent: FIXED[id][1], dir: true, sys: true } : null); }
  canAdd(id) { return !!this.get(id)?.dir && !LOCKED.has(id) && !this.inBin(id); }
  children(id) { const f = id === 'pc' ? [] : Object.keys(FIXED).filter((k) => FIXED[k][1] === id).map((k) => this.get(k)), own = [...this.nodes.values()].filter((n) => n.parent === id); return [...f, ...own.sort((a, b) => b.dir - a.dir || a.name.localeCompare(b.name, 'th', { numeric: true }))]; }
  /* เส้นทางจากบนสุดลงมา */
  path(id) { const out = []; let n = this.get(id); while (n && out.length < 60) { out.unshift(n); n = n.parent ? this.get(n.parent) : null; } return out; }
  inBin(id) { return id === 'bin' || this.path(id)[0]?.id === 'bin'; }
  free(parent, name, skip) { const used = new Set(this.children(parent).filter((n) => n.id !== skip).map((n) => n.name.toLowerCase())); if (!used.has(name.toLowerCase())) return name; const m = /^(.*?)(\.txt)?$/i.exec(name); for (let i = 2; ; i++) { const t = `${m[1]} (${i})${m[2] || ''}`; if (!used.has(t.toLowerCase())) return t; } }
  newId() { let i = Math.floor(Math.random() * 36 ** 8); while (this.nodes.has(`n${i.toString(36)}`)) i++; return `n${i.toString(36)}`; }
  size() { let t = 0; for (const n of this.nodes.values()) t += n.name.length + n.text.length + 90; return t; }
  /* คืนค่าเป็นรายการที่สร้าง หรือข้อความบอกเหตุผลที่สร้างไม่ได้ */
  add(parent, dir, name) {
    if (!this.canAdd(parent)) return { err: 'สร้างของใหม่ตรงนี้ไม่ได้' }; if (this.nodes.size >= MAX.nodes) return { err: `เก็บได้สูงสุด ${MAX.nodes} รายการ ลบของเก่าออกก่อน` };
    if (this.path(parent).filter((n) => !n.sys).length >= MAX.depth) return { err: 'โฟลเดอร์ซ้อนกันลึกเกินไป' };
    const n = { id: this.newId(), name: this.free(parent, cleanName(name) || (dir ? 'โฟลเดอร์ใหม่' : 'โน้ตใหม่.txt')), dir: !!dir, parent, from: '', text: '', at: Date.now() }; this.nodes.set(n.id, n);
    if (!this.save()) { this.nodes.delete(n.id); return { err: 'พื้นที่เก็บของเบราว์เซอร์เต็ม' }; } return { node: n };
  }
  rename(id, name) { const n = this.nodes.get(id); let t = cleanName(name); if (!n || !t) return { err: 'ชื่อนี้ใช้ไม่ได้' }; if (!n.dir && !/\.txt$/i.test(t)) t += '.txt'; const old = n.name; n.name = this.free(n.parent, t, id); if (!this.save()) { n.name = old; return { err: 'พื้นที่เก็บของเบราว์เซอร์เต็ม' }; } return { node: n }; }
  write(id, text) { const n = this.nodes.get(id); if (!n || n.dir) return { err: 'ไม่พบโน้ตนี้แล้ว' }; const t = cleanText(text), old = n.text; if (this.size() - old.length + t.length > MAX.total) return { err: 'พื้นที่เก็บของเบราว์เซอร์เต็ม' }; n.text = t; n.at = Date.now(); if (!this.save()) { n.text = old; return { err: 'พื้นที่เก็บของเบราว์เซอร์เต็ม' }; } return { node: n }; }
  remove(id) { const n = this.nodes.get(id); if (!n || this.inBin(id)) return; n.from = n.parent; n.name = this.free('bin', n.name, id); n.parent = 'bin'; this.save(); }
  restore(id) { const n = this.nodes.get(id); if (!n || n.parent !== 'bin') return; const to = this.canAdd(n.from) ? n.from : 'desktop'; n.name = this.free(to, n.name, id); n.parent = to; n.from = ''; this.save(); }
  /* ลบถาวรพร้อมของข้างใน */
  purge(id) { const go = (k) => { for (const n of [...this.nodes.values()]) if (n.parent === k) { go(n.id); this.nodes.delete(n.id); } }; if (id === 'bin') go('bin'); else if (this.nodes.has(id) && this.inBin(id)) { go(id); this.nodes.delete(id); } this.save(); }
  recent(k = 4) { return [...this.nodes.values()].filter((n) => !n.dir && !this.inBin(n.id)).sort((a, b) => b.at - a.at).slice(0, k); }
}
