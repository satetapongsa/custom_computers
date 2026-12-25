import * as THREE from 'three';
import { dispose } from '../core/builder.js';
import { sampleZone } from '../core/led.js';
import { byId, LAPTOPS } from '../data/index.js';
import { buildLaptop, buildStand, LAP_LAYERS } from './laptop.js';
import { buildMacBox, buildIMac, BOX_LAYERS, IMAC_LAYERS } from './mac.js';

const WHITE = new THREE.Color('#ffffff'), PART = { bottom: 'inside', battery: 'inside', board: 'inside', cool: 'inside', deck: 'lapkeys', lid: 'lapbody', base: 'macmodel', psu: 'inside', shell: 'macmodel', back: 'macmodel', panel: 'inside', glass: 'macmodel' };
export const layersOf = (s) => (s.mode === 'lap' ? LAP_LAYERS : s.mac.id === 'imac-24' ? IMAC_LAYERS : BOX_LAYERS);
/* ตัวเครื่องของโหมดโน้ตบุ๊กและ Mac มีหน้าที่เดียวกับตัวเคสในโหมดคอมประกอบ */
export class Unit {
  constructor() {
    this.root = new THREE.Group(); this.root.name = 'unit'; this.root.scale.setScalar(0.01); this.explode = 0; this.explodeTo = 0; this.gap = 1; this.power = 1; this.powerTo = 1; this.hide = {}; this.inv = new THREE.Matrix4(); this.shut = false; this.ang = 110; this.lift = 0;
    /* จำนวนดวงไฟเท่ากับเคส สลับโหมดแล้วการ์ดจอไม่ต้องเตรียมเชดเดอร์ใหม่ */
    this.lights = [0, 1, 2].map(() => { const l = new THREE.PointLight('#fff', 0, 0, 1); this.root.add(l); return l; });
  }
  clear() { if (this.cur) { dispose(this.cur.group); this.cur.own.forEach((x) => x.dispose()); this.cur = null; } if (this.st) { dispose(this.st); this.st = null; this.stKey = ''; } this.free(); }
  free() { this.scr?.own.forEach((x) => x.dispose()); this.scr = null; this.scrKey = ''; }
  update(s, L, setup, { info = [], img = null, n = 0 } = {}) {
    this.mode = s.mode; const on = s.mode !== 'pc'; this.root.visible = on; if (!on) { this.clear(); return; }
    const lap = s.mode === 'lap', m = lap ? byId(LAPTOPS, s.lap.id) : null, asp = lap ? m.asp : 16 / 9, own = lap || s.mac.id === 'imac-24', J = JSON.stringify, u = s.setup, sk = own ? J([u.screen, asp, u.screen === 'spec' && [info, s.rgb.all.a, s.rgb.all.b], u.screen === 'image' && n]) : '', { angle, stand, sound, ...look } = lap ? s.lap : s.mac; void stand; void sound;
    const old = this.scr, fresh = own && sk !== this.scrKey ? setup.screen(u.screen, { asp }, info, img, s.rgb.all.a, s.rgb.all.b) : null, sc = fresh || old, key = s.mode + J(look);
    if (!this.cur || this.cur.key !== key) { if (this.cur) { dispose(this.cur.group); this.cur.own.forEach((x) => x.dispose()); } const c = lap ? buildLaptop(s, sc.mat) : own ? buildIMac(s, sc.mat) : buildMacBox(s); c.key = key; for (const k in c.layers) c.layers[k].userData.part = PART[k]; this.cur = c; this.root.add(c.group); }
    else if (fresh && old) this.cur.group.traverse((o) => { if (o.material === old.mat || o.material === setup.page?.mat) o.material = fresh.mat; });
    if (fresh) { old?.own.forEach((x) => x.dispose()); this.scr = fresh; this.scrKey = sk; } if (!own) this.free();
    const sk2 = lap && s.lap.stand !== 'none' ? `${s.lap.stand}${m.id}` : ''; if (sk2 !== (this.stKey || '')) { if (this.st) dispose(this.st); this.st = null; if (sk2) { this.st = buildStand(s.lap.stand, m.dims[0], m.dims[1], L.stand); this.st.position.y = -L.stand; this.st.userData.part = 'lapbody'; this.root.add(this.st); } this.stKey = sk2; }
    this.L = L; this.angTo = lap ? angle : 0; if (this.angSet === undefined) { this.ang = this.angTo; this.angSet = true; } this.base = L.unit[1]; this.pose(s);
    const c = this.cur; if (own) { setup.host = { group: c.group, smat: this.scr.mat, asp }; setup.dim = this.scr.dim; setup.curve = 0; setup.asp = asp; if (setup.type) setup.typing(true); } if (lap) { c.rig.u.uReact.value = { none: 0, glow: 1, ripple: 2 }[s.kb.react]; this.hands(s, setup); }
    const P = lap ? [[0, 90, -105], [0, 40, 150], [60, 210, -560]] : [[0, 260, 260], [-300, 120, 200], [80, 260, -520]]; this.lights.forEach((l, i) => l.position.set(...P[i])); this.apply(true);
  }
  /* พิมพ์บนแป้นของโน้ตบุ๊กเอง: ใช้แป้นในเครื่องแทน และเก็บคีย์บอร์ดบนโต๊ะไว้ชั่วคราว */
  hands(s, setup) { const own = this.own || !s.kb.on, kb = setup.slots.keyboard; setup.rig = own ? this.cur.rig : kb.rig; for (const k of ['keyboard', 'kbwire']) if (setup.slots[k]) setup.slots[k].group.visible = !this.own && !this.explodeTo; }
  /* บอกตำแหน่งจอและแป้นให้ระบบกล้องกับโหมดพิมพ์ใช้ */
  pose(s) {
    const L = this.L, c = this.cur, up = L.unit[1]; if (s.mode === 'lap') { const G = c.G, a = (this.angTo - 90) * Math.PI / 180, y = up + G.y1 + 0.5 + G.sy * Math.cos(a), z = G.hz - G.sy * Math.sin(a); L.mons = [{ p: [0, y, z], ry: 0 }]; L.sh = G.sh * Math.cos(a); L.sw = G.sw; L.fw = G.sw; if (L.kb0 === undefined) L.kb0 = L.kb || null; L.kb = L.kb0; if (this.own || !s.kb.on) L.kb = { p: [c.keysAt[0], up + c.keysAt[1], c.keysAt[2]], w: c.keySize[0], d: c.keySize[1], rest: 0, own: true }; }
    else if (c.screen) { L.mons = [{ p: [0, c.screen.y, 0], ry: 0 }]; L.sh = c.screen.h; L.sw = L.fw = c.screen.w; }
  }
  apply(force) {
    const e = this.explode * this.gap, k = JSON.stringify([e, this.hide]); if (!force && k === this.lastK) return; this.lastK = k; const c = this.cur; if (!c) return;
    const mv = (o) => { const h = o.userData.home, x = o.userData.ex; o.position.set(h[0] + x[0] * e, h[1] + x[1] * e, h[2] + x[2] * e); }; for (const i in c.layers) { mv(c.layers[i]); c.layers[i].visible = !this.hide[i]; } for (const i in c.parts) mv(c.parts[i]);
  }
  tick(dt, s, turning) {
    if (!this.cur || !this.root.visible) return; const f = (k) => 1 - Math.exp(-dt * k); this.explode += (this.explodeTo - this.explode) * f(5); if (Math.abs(this.explode - this.explodeTo) < 0.002) this.explode = this.explodeTo; this.power += (this.powerTo - this.power) * f(2.6); if (Math.abs(this.power - this.powerTo) < 0.003) this.power = this.powerTo;
    if (this.cur.open) { const to = this.shut ? 0 : this.angTo; this.ang += (to - this.ang) * f(7); if (Math.abs(this.ang - to) < 0.05) this.ang = to; this.cur.open(this.ang); }
    // ยกเครื่องขึ้นเล็กน้อยตอนหันข้าง จะได้ไม่ทะลุคีย์บอร์ด
    const a = this.root.rotation.y, up = s.mode === 'lap' ? Math.min(1, Math.abs(Math.sin(a)) * 2.4) * (s.kb.on || this.L.stand ? 64 : 34) : 0; this.lift += (up - this.lift) * f(9); this.root.position.y = (this.base + this.lift) * 0.01; void turning;
    this.apply(); this.root.updateMatrixWorld(); this.inv.copy(this.root.matrixWorld).invert(); for (const r of this.cur.rotors) r.rotation.z -= dt * 13 * this.power;
    const lap = s.mode === 'lap', Z = lap ? ['laptop', 'lapbar', 'lapbar'] : ['desk', 'desk', 'desk']; this.lights.forEach((l, i) => { sampleZone(Z[i], l.position.x, l.position.y, l.color); if (i === 2) { l.color.copy(WHITE); l.intensity = 4.2 * (lap ? Math.min(1, Math.max(0, this.ang - 20) / 80) : 1); return; } l.intensity = (lap ? (i ? (s.lap.bar && this.cur.m.bar ? 0.3 : 0) : 0.32) : 0.25); });
    // ไฟส่องงานตอนแยกชั้น ให้เห็นแผงวงจรชัด
    const x = this.explode, k = this.lights[0]; if (x > 0.01) { k.color.lerp(WHITE, x); k.intensity += x * 4.2 * this.gap; } k.position.y = (lap ? 90 : 260) + x * 640 * this.gap; k.position.z = (lap ? -105 : 260) + x * (lap ? 325 : 260);
    if (this.cur.rig && s.kb.on && !this.own) this.cur.rig.tick(dt);
  }
  /* มุมกล้องของแต่ละปุ่มและหมวด หน่วยเป็นมิลลิเมตร */
  cam(name) {
    if (name.startsWith('layer:')) return this.near(name.slice(6));
    const c = this.cur, up = this.base, lap = this.mode === 'lap', V = (t, dir, size, turn = 0) => ({ target: new THREE.Vector3(...t).multiplyScalar(0.01), dir: new THREE.Vector3(...dir).normalize(), size, turn });
    if (lap) { const G = c.G, H = G.y1 + G.Ld * 0.95; return { hero: V([0, up + H * 0.42, 0], [0.5, 0.42, 1], [G.W * 1.42, H * 1.45]), lapmodel: V([0, up + H * 0.42, 0], [0.5, 0.42, 1], [G.W * 1.42, H * 1.45]), lapspec: V([0, up + H * 0.42, 0], [-0.42, 0.36, 1], [G.W * 1.42, H * 1.45]), front: V([0, up + H * 0.45, 0], [0, 0.16, 1], [G.W * 1.2, H * 1.35]), side: V([0, up + H * 0.42, 0], [0.12, 0.14, 1], [G.D * 1.7, H * 1.4], Math.PI / 2), back: V([0, up + H * 0.45, 0], [-0.3, 0.3, 1], [G.W * 1.4, H * 1.4], Math.PI), lapbody: V([0, up + H * 0.45, 0], [-0.42, 0.34, 1], [G.W * 1.45, H * 1.45], Math.PI), top: V([0, up + 20, 20], [0, 1, 0.42], [G.W * 1.2, G.D * 1.25]), lapkeys: V([0, up + 20, 14], [-0.22, 0.82, 1], [G.W * 1.08, G.D * 1.02]), inside: V([10, up + 370 * this.gap + 30, 0], [0.62, 0.5, 1], [G.W * 1.75, 650 * this.gap + 250]) }[name]; }
    const [W, H, D] = c.size, y = H / 2, k = c.flat ? 1.3 : 1.9; return { hero: V([0, y, 0], [0.5, c.flat ? 0.2 : 0.42, 1], [W * k, H * k]), macmodel: V([0, y, 0], [0.5, c.flat ? 0.2 : 0.42, 1], [W * k, H * k]), front: V([0, y, 0], [0, 0.1, 1], [W * k, H * k]), side: V([0, y, 0], [0.1, 0.1, 1], [D * 2.2, H * k], Math.PI / 2), back: V([0, y, 0], [0.24, 0.16, 1], [W * k, H * k], Math.PI), top: V([0, y, 0], [0, 1, 0.5], [W * k, D * k]), inside: c.flat ? V([0, y, -20], [1, 0.3, 0.8], [W * 1.5, H * 1.35]) : V([0, c.span * this.gap * 0.5, 0], [0.62, 0.42, 1], [W * 2.4, c.span * this.gap * 1.24 + 40]) }[name];
  }
  /* กล้องส่องชั้นเดียว และซ่อนชั้นที่ทับอยู่ข้างบน */
  near(id) {
    const c = this.cur, o = c.layers[id]; if (!o) return null; const e = this.gap, h = o.userData.home, x = o.userData.ex, lap = this.mode === 'lap', [W, H, D] = lap ? [c.G.W, c.G.Ld, c.G.D] : c.size, p = [h[0] + x[0] * e, this.base + h[1] + x[1] * e, h[2] + x[2] * e], V = (t, d, size) => ({ target: new THREE.Vector3(...t).multiplyScalar(0.01), dir: new THREE.Vector3(...d).normalize(), size, turn: 0 });
    if (lap && id === 'lid') return V([0, p[1] + H * 0.5, p[2]], [0.4, 0.2, 1], [W * 1.3, H * 1.4]); if (c.flat) return V([0, H * 0.6, p[2]], [0.2, 0.12, 1], [W * 1.1, H * 0.9]); if (id === 'shell') return V([0, p[1] + H * 0.5, 0], [0.5, 0.42, 1], [W * 1.9, H * 1.9]); return V([0, p[1] + (lap ? 8 : 24), lap ? (id === 'battery' ? D * 0.2 : id === 'board' || id === 'cool' ? -D * 0.14 : 0) : 0], [0, 1, 0.55], [W * (lap ? 1.08 : 1.5), D * (lap ? 0.74 : 1.3)]);
  }
  only(id) { const l = Object.keys(this.cur.layers), i = l.indexOf(id), flat = this.cur.flat; this.hide = {}; l.forEach((k, j) => { if (j > i) this.hide[k] = true; }); void flat; }
  /* ป้ายชื่อชั้นที่ลอยอยู่ข้างชิ้น คืนจุดในฉาก */
  tags() { const c = this.cur; if (!c) return []; return c.tags.filter((t) => !this.hide[t.layer]).map((t) => { const o = c.layers[t.layer], p = t.lid ? new THREE.Vector3(t.p[0], c.G.Ld * 0.55, -c.G.lt / 2) : new THREE.Vector3(...t.p).sub(new THREE.Vector3(...o.userData.home)); return { ...t, at: o.localToWorld(p) }; }); }
}
