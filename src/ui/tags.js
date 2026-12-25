import * as THREE from 'three';
import { h } from './dom.js';
/* ป้ายชื่อชั้นที่ลอยข้างชิ้นตอนแยกเลเยอร์ */
export class Tags {
  constructor(engine, unit, open) { this.engine = engine; this.unit = unit; this.open = open; this.el = h('div', { class: 'tags' }); this.v = new THREE.Vector3(); this.key = ''; this.on = false; }
  tick() {
    const U = this.unit, on = U.root.visible && U.explode > 0.25 && !this.engine.lock; if (on !== this.on) { this.on = on; this.el.classList.toggle('on', on); } if (!on) return;
    const l = U.tags(), k = l.map((t) => t.layer + t.name + t.sub).join(); if (k !== this.key) { this.key = k; this.box = l.map((t) => h('button', { type: 'button', title: 'ดูชั้นนี้ใกล้ๆ', onclick: () => this.open(t.layer) }, h('b', {}, t.name), h('small', {}, t.sub))); this.el.replaceChildren(...this.box); }
    const { w, h: H, camera: c } = this.engine, ps = l.map((t, i) => { this.v.copy(t.at).project(c); return { i, x: (this.v.x + 1) * w / 2, y: (1 - this.v.y) * H / 2 }; }).sort((a, b) => a.y - b.y); let last = -99; for (const p of ps) { p.y = Math.max(p.y, last + 42); last = p.y; this.box[p.i].style.transform = `translate(${Math.min(p.x + 8, w - 190).toFixed(1)}px,${p.y.toFixed(1)}px) translateY(-50%)`; }
  }
}
