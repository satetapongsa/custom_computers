import * as THREE from 'three';
import { Builder, cbox, dispose, plane } from '../core/builder.js';
import { CPUS, GPU_CHIPS, GPU_CARDS, BOARDS, RAMS, RAM_KITS, COOLERS, FANS, PSUS, SSDS, CASES, CASE_COLORS, byId, cardsFor } from '../data/index.js';
import { computeLayout } from './layout.js';
import { buildCase } from './case.js';
import { buildBoard, buildCpu, boardAnchors } from './board.js';
import { buildRam } from './ram.js';
import { buildGpu } from './gpu.js';
import { buildPump, radiator, buildAir, hoses, buildLoopBlock, pipes, buildRes, buildDistro } from './cooler.js';
import { buildPsu, buildSsd } from './psu.js';
import { buildCables } from './cables.js';
import { FanSet, fanParts } from './fan.js';
import { plastic, acrylic, metal, isLight, clipShadow } from '../core/materials.js';
import { ledMat, sampleZone, zones } from '../core/led.js';
import { blob } from '../core/textures.js';

export const caseHex = (s) => (s.case.color === 'custom' ? s.case.hex : CASE_COLORS.find((c) => c.id === s.case.color)?.hex || '#15161a');
export function resolve(s) {
  const chip = byId(GPU_CHIPS, s.gpu.chip), cards = cardsFor(chip);
  /* สีที่ผู้ใช้แต่งเองทับสีของรุ่น โดยต่อท้ายรหัสเพื่อให้รู้ว่าต้องสร้างใหม่ */
  const T = (k, x, f) => { const t = s.tint[k]; return t ? { ...x, ...f(t.a, t.b), id: `${x.id}|${t.a}${t.b}`, tinted: true } : x; }, ab = (a, b) => ({ body: a, accent: b });
  return { case: byId(CASES, s.case.id), cpu: byId(CPUS, s.cpu.id), board: T('board', byId(BOARDS, s.board.id), (a, b) => ({ tint: { hs: a, ac: b } })), ram: T('ram', byId(RAMS, s.ram.id), ab), kit: byId(RAM_KITS, s.ram.kit), chip, card: T('gpu', cards.find((c) => c.id === s.gpu.card) || cards[0] || GPU_CARDS[0], ab), cooler: T('cooler', byId(COOLERS, s.cooler.id), (a, b) => ({ body: a, fanBody: a, blade: b, metal: b })), fan: T('fans', byId(FANS, s.fans.id), (a, b) => ({ body: a, blade: b })), psu: T('psu', byId(PSUS, s.psu.id), ab), ssd: T('ssd', byId(SSDS, s.ssd.id), ab) };
}

/* ตัวเครื่องทั้งหมด สร้างใหม่เฉพาะชิ้นที่ค่าของมันเปลี่ยน */
export class PC {
  constructor() {
    this.root = new THREE.Group(); this.root.name = 'pc'; this.root.scale.setScalar(0.01);
    this.slots = {}; this.explode = 0; this.explodeTo = 0; this.power = 1; this.powerTo = 1; this.show = { panels: true, cooler: true, back: true };
    const sh = new THREE.Mesh(plane(1, 1), clipShadow('pc', 0.85)); sh.rotation.x = -Math.PI / 2; sh.position.y = 2; sh.renderOrder = 1; this.shadow = sh; this.root.add(sh);
    const gl = new THREE.Mesh(plane(1, 1), ledMat('case', 'haze', { map: blob(1.4), gain: 0.15, clip: 'pc' })); gl.geometry.setAttribute('aLed', new THREE.Float32BufferAttribute([0, 1, 0, 1], 1)); gl.rotation.x = -Math.PI / 2; gl.position.y = 2.8; gl.renderOrder = 2; this.under = gl; this.root.add(gl);
    this.lights = [0, 1, 2].map(() => { const l = new THREE.PointLight('#fff', 0, 0, 1); this.root.add(l); return l; });
    this.inv = new THREE.Matrix4(); this.box = {};
  }
  put(name, key, build) {
    const cur = this.slots[name]; if (cur && cur.key === key) return cur;
    if (cur) dispose(cur.group);
    const n = build(); n.key = key; n.group.name = name; n.group.userData.part = name; this.slots[name] = n; this.root.add(n.group); return n;
  }
  drop(name) { if (this.slots[name]) { dispose(this.slots[name].group); delete this.slots[name]; } }

  update(s) {
    const P = resolve(s), J = JSON.stringify, loop = P.cooler.type === 'loop';
    const L = computeLayout(P.case, P.board, P.cooler, { radSize: s.cooler.size, radSpot: s.cooler.spot, fans: s.fans.at }); this.L = L; this.P = P;
    const lk = J([P.case.id, P.board.form, P.cooler.type, P.cooler.thick, /distro/i.test(P.cooler.name), s.cooler.size, s.cooler.spot, s.fans.at]);
    const A = boardAnchors(P.board.form), [bx, by, bz] = L.board, white = s.cooler.color === 'white';
    const place = (g, p, r, ex) => { g.position.set(...p); if (r) g.rotation.set(...r); g.userData.home = p.slice(); g.userData.ex = ex; };
    const cs = this.put('case', J([lk, caseHex(s)]), () => buildCase(P.case, caseHex(s), L, P.board.form)); this.caseParts = cs;
    place(this.put('board', P.board.id, () => buildBoard(P.board)).group, L.board, null, [0, 0, 0]);
    const cpu = [bx + A.cpu[0], by - A.cpu[1], bz + 3];
    place(this.put('cpu', P.cpu.id, () => buildCpu(P.cpu)).group, cpu, null, [0, 0, 70]);
    // แรม: เสียบช่อง 2 และ 4 ก่อนตามคู่มือบอร์ด
    const nS = A.dimm.length, n = Math.min(P.kit.n, nS), order = nS === 2 ? [1, 0] : n === 2 ? [1, 3] : [0, 1, 2, 3].slice(n === 1 ? 1 : 0), pos = order.slice(0, n).map((i) => A.dimm[i]);
    place(this.put('ram', J([P.ram.id, pos]), () => buildRam(P.ram, pos)).group, [bx, by - A.dimmY, bz + 7], null, [0, 0, 150]);
    // การ์ดจอ
    const water = loop ? { coolant: s.cooler.coolant, metal: P.cooler.metal } : null;
    const G = this.put('gpu', J([P.card.id, P.chip.id, water]), () => buildGpu(P.card, P.chip, { water })), vert = s.gpu.mount === 'vertical', gd = G.dims;
    const gp = vert ? [bx - 4, Math.max(L.floor + 32, by - A.pcie - 128), Math.min(L.trayZ + 84, L.zG - gd.T - 12)] : [bx - 4, by - A.pcie + 7, bz + 12];
    G.group.scale.setScalar(Math.min(1, (L.main - 14 - (vert ? 0 : 16)) / gd.H, (L.gpuEnd - gp[0]) / gd.L)); const gs = G.group.scale.x;
    place(G.group, gp, vert ? [0, 0, 0] : [Math.PI / 2, 0, 0], vert ? [0, -20, 170] : [0, -40, 190]);
    // SSD
    place(this.put('ssd', J([P.ssd.id, s.ssd.size]), () => buildSsd(P.ssd, s.ssd.size)).group, [bx + A.m2[0], by - A.m2[1], bz + 1.6], null, [0, 0, 60]);
    // เพาเวอร์
    const pu = this.put('psu', J([P.psu.id, s.psu.watt]), () => buildPsu(P.psu, s.psu.watt)); place(pu.group, L.psu.p, L.psu.r, L.dual ? [0, 0, -260] : [0, 0, 230]); pu.group.scale.set(...L.psu.s);
    // ชุดระบายความร้อน
    const ck = J([lk, P.cooler.id, white, P.board.form, P.ram.h, vert, G.key, loop && s.cooler.coolant, bx, by]);
    const C = this.put('cooler', ck, () => this.buildCooler(P, L, s, cpu, white, vert, gp, gs, G)); C.group.userData.home = [0, 0, 0]; C.group.userData.ex = [0, 0, 0];
    // พัดลม
    const fk = J([P.fan.id, s.fans.color, L.fans]), fcol = P.fan.tinted ? 'custom' : s.fans.color;
    this.put('fans', fk, () => { const f = new FanSet(fanParts(P.fan, { color: fcol }), L.fans); return { group: f.group, set: f }; });
    // สาย
    const pw = G.anchors.power, gpow = { vertical: vert, pin12: G.anchors.pin12, p: vert ? [gp[0] + pw[0] * gs, gp[1] + pw[1] * gs, gp[2] + pw[2] * gs] : [gp[0] + pw[0] * gs, gp[1] - pw[2] * gs, gp[2] + pw[1] * gs] };
    this.put('cables', J([lk, s.cables, gpow, P.board.form]), () => ({ group: buildCables(L, A, gpow, s.cables) }));
    // ขายึดการ์ด
    const need = vert || s.gpu.support;
    if (need) this.put('support', J([vert, gp, gd, L.floor, s.gpu.support]), () => ({ group: support(vert, gp, gd, L, gs) })); else this.drop('support');
    const sz = this.shadow; sz.scale.set(L.D * 1.75, L.W * 2.1, 1); this.under.scale.set(L.D * (s.setup.on ? 2 : 2.7), L.W * (s.setup.on ? 2.6 : 3.6), 1);
    const pts = [[L.xF - 90, by - 150, L.trayZ + 110], [bx + 130, vert ? gp[1] + 178 : by - 226, L.zG - 26], [bx + 120, L.yT - 80, L.trayZ + 120]]; this.lights.forEach((l, i) => l.position.set(...pts[i]));
    this.soft = [caseHex(s), P.card.body, white ? '#fff' : '#000'].map((c) => (isLight(c) ? 0.55 : 1));
    this.apply(true);
    return P;
  }

  buildCooler(P, L, s, cpu, white, vert, gp, gs, G) {
    const g = new THREE.Group(), c = { ...P.cooler, coolant: s.cooler.coolant }, out = { group: g, sub: [] };
    const sub = (o, p, r, ex) => { o.position.set(...p); if (r) o.rotation.set(...r); o.userData.home = p.slice(); o.userData.ex = ex; g.add(o); out.sub.push(o); return o; };
    const top = [cpu[0], cpu[1], cpu[2] + 5];
    if (c.type === 'air') { const a = buildAir(c, L.main - 26, P.ram.h + 14); out.fanSet = a.fanSet; sub(a.group, top, null, [0, 0, 190]); return out; }
    const R = L.rad; let ends = null, dir = null;
    if (R) {
      const B = new Builder(), rot = { top: [Math.PI / 2, 0, 0], side: [0, 0, Math.PI / 2], front: [0, Math.PI / 2, Math.PI / 2, 'YXZ'] }[R.spot];
      const d = radiator(B, R.size, white, c.brand, R.thick), rg = B.build('rad');
      const h = new THREE.Group(); if (R.spot === 'front') { h.rotation.set(0, Math.PI / 2, 0); const h2 = new THREE.Group(); h2.rotation.z = Math.PI / 2; h2.add(rg); h.add(h2); } else { h.rotation.set(rot[0], rot[1], rot[2]); h.add(rg); }
      sub(h, R.p, null, { top: [0, 190, 0], side: [230, 0, 0], front: [130, 0, 0] }[R.spot]);
      const e = d.L / 2 - 10;
      if (R.spot === 'top') { dir = [0, -1, 0]; ends = [[R.p[0] + e, R.p[1] - R.thick / 2, R.p[2] + 24], [R.p[0] + e, R.p[1] - R.thick / 2, R.p[2] - 24]]; }
      if (R.spot === 'side') { dir = [0, 0, 1]; ends = [[R.p[0] - 26, R.p[1] + e, R.p[2] + R.thick / 2], [R.p[0] + 26, R.p[1] + e, R.p[2] + R.thick / 2]]; }
      if (R.spot === 'front') { dir = [-1, 0, 0]; ends = [[R.p[0] - R.thick / 2, R.p[1] + e, R.p[2] + 26], [R.p[0] - R.thick / 2, R.p[1] + e, R.p[2] - 26]]; }
    }
    if (c.type === 'aio') {
      const p = buildPump(c, white && !c.tinted); sub(p.group, top, null, [0, 0, 190]);
      if (ends) { const w = (q) => [top[0] + q[0], top[1] + q[1], top[2] + q[2]]; out.hose = hoses(p.ports.map(w), ends, dir, white); g.add(out.hose); }
      return out;
    }
    const b = buildLoopBlock(c); sub(b.group, top, null, [0, 0, 190]);
    const w = b.ports.map((q) => [top[0] + q[0], top[1] + q[1], top[2] + q[2]]), list = [];
    const ports = G.anchors.ports?.map((q) => (vert ? [gp[0] + q[0] * gs, gp[1] + q[1] * gs, gp[2] + q[2] * gs] : [gp[0] + q[0] * gs, gp[1] - q[2] * gs, gp[2] + q[1] * gs])) || null, zF = Math.min(L.zG - 14, Math.max(w[0][2] + 26, ports ? (vert ? ports[0][2] : ports[0][2] + 20) : 0));
    let inlet;
    if (L.distro) { sub(buildDistro(c, L.distro.w, L.distro.h), L.distro.p, null, [170, 0, 0]); const d = L.distro; inlet = [[d.p[0] - 44, d.p[1] - d.h * 0.14, d.p[2] + 22], [d.p[0] - 44, d.p[1] + d.h * 0.18, d.p[2] + 22]]; }
    else { const h = 170, x = Math.min(L.xF - 44, Math.max(L.boardR + 38, L.xF - 90)), z = L.trayZ + Math.min(L.main - 40, 78); const res = sub(buildRes(c, h), [x, L.floor + (L.dual ? 30 : 2), z], null, [190, 0, 0]); void res; inlet = [[x - 33, L.floor + 52, z], [x, L.floor + (L.dual ? 30 : 2) + 60 + h, z]]; }
    if (ports) {
      if (vert) { list.push([w[0], [w[0][0], w[0][1], ports[0][2]], [ports[0][0], w[0][1], ports[0][2]], ports[0]]); }
      else list.push([w[0], [w[0][0], w[0][1], zF], [w[0][0], ports[0][1], zF], [ports[0][0], ports[0][1], zF], ports[0]]);
      const q = ports[1], i0 = inlet[0]; 
      if (L.distro) list.push(vert ? [q, [q[0], i0[1] + 40, q[2]], [i0[0], i0[1] + 40, q[2]], [i0[0], i0[1], q[2]], i0] : [q, [q[0], q[1], zF - 4], [i0[0], q[1], zF - 4], [i0[0], i0[1], zF - 4], i0]);
      else list.push(vert ? [q, [q[0], q[1] + 26, q[2]], [i0[0] - 22, q[1] + 26, q[2]], [i0[0] - 22, i0[1], i0[2]], i0] : [q, [q[0], q[1], zF - 4], [i0[0] - 20, q[1], zF - 4], [i0[0] - 20, i0[1], i0[2]], i0]);
    }
    if (ends) { const e0 = ends[0], y = R.spot === 'top' ? e0[1] - 40 : e0[1]; list.push(R.spot === 'top' ? [w[1], [w[1][0], w[1][1], w[1][2] + 24], [w[1][0], y - 4, w[1][2] + 24], [e0[0], y - 4, w[1][2] + 24], [e0[0], y, e0[2]], e0] : [w[1], [w[1][0], w[1][1], w[1][2] + 24], [e0[0] + dir[0] * 34, e0[1], w[1][2] + 24], [e0[0] + dir[0] * 34, e0[1] + 0.1, e0[2] + dir[2] * 34], e0]); }
    out.hose = pipes(list, s.cooler.coolant, c.metal); g.add(out.hose);
    return out;
  }

  apply(force) {
    const e = this.explode; if (!force && this.lastE === e && this.lastShow === JSON.stringify(this.show)) return; this.lastE = e; this.lastShow = JSON.stringify(this.show);
    const mv = (o) => { const h = o.userData.home || [0, 0, 0], x = o.userData.ex; if (x) o.position.set(h[0] + x[0] * e, h[1] + x[1] * e, h[2] + x[2] * e); };
    for (const k in this.slots) { const S = this.slots[k]; if (k === 'case') { for (const q of ['side', 'front', 'top', 'back']) mv(S[q]); continue; } if (S.group.userData.home) mv(S.group); S.sub?.forEach(mv); if (S.hose) S.hose.visible = e < 0.02; }
    if (this.slots.cables) this.slots.cables.group.visible = e < 0.02; if (this.slots.support) this.slots.support.group.visible = e < 0.02;
    const c = this.caseParts; if (c) { c.side.visible = this.show.panels; c.front.visible = true; c.back.visible = this.show.back; c.top.visible = true; }
    if (this.slots.cooler) this.slots.cooler.group.visible = this.show.cooler;
  }
  tick(dt, s) {
    const k = 1 - Math.exp(-dt * 5); this.explode += (this.explodeTo - this.explode) * k; if (Math.abs(this.explode - this.explodeTo) < 0.002) this.explode = this.explodeTo;
    this.power += (this.powerTo - this.power) * (1 - Math.exp(-dt * 2.6)); if (Math.abs(this.power - this.powerTo) < 0.003) this.power = this.powerTo;
    this.apply(); this.root.updateMatrixWorld(); this.inv.copy(this.root.matrixWorld).invert();
    const v = s.fans.rpm / 1200 * 11 * this.power;
    this.slots.fans?.set.tick(dt, v, this.explode); this.slots.cooler?.fanSet?.tick(dt, v, 0);
    for (const r of this.slots.gpu?.rotors || []) r.rotation.z -= dt * v * 1.15 * r.userData.dir;
    const L = this.lights, Z = [['fans', 0.55], ['gpu', 0.35], ['cooler', 0.4]];
    L.forEach((l, i) => { sampleZone(Z[i][0], l.position.x, l.position.y, l.color); l.intensity = 5 * this.soft[i] * Z[i][1] * (zones[Z[i][0]].dim ?? 1) * this.glowK(i); });
  }
  /* ความสว่างของดวงไฟขึ้นกับว่าชิ้นนั้นมีไฟจริงหรือไม่ */
  glowK(i) { const P = this.P; if (!P) return 0; if (i === 0) return P.fan.led === 'none' ? 0.02 : Math.min(1, this.L.fans.length / 6); if (i === 1) return this.P.card.led.length ? 0.7 : 0.02; return P.cooler.type === 'air' ? (P.cooler.rgb ? 0.7 : 0.02) : P.cooler.face === 'plain' ? 0.1 : 0.8; }
  /* จุดเล็งกล้องของแต่ละหมวด (หน่วยฉาก) */
  focus(cat) {
    const L = this.L, s = (p) => new THREE.Vector3(p[0], p[1], p[2]).multiplyScalar(0.01), [bx, by, bz] = L.board, g = (k) => this.slots[k].group.position.toArray();
    const mid = [0, L.foot + L.H / 2, 0];
    const F = { board: [[bx + 122, by - 150, bz], [0.25, 0.12, 1], 5.4], cpu: [g('cpu'), [0.12, 0.1, 1], 2.1], ram: [[bx + 190, by - 80, bz + 40], [0.75, 0.35, 1], 3.1], ssd: [g('ssd'), [0.1, 0.35, 1], 2.4], cooler: [[bx + 125, by - 70, bz + 60], [0.35, 0.18, 1], 4.8], gpu: [[bx + 160, this.slots.gpu.group.position.y - (this.vertical ? -60 : 30), bz + 110], [0.3, this.vertical ? 0.1 : -0.2, 1], 7.2], psu: [L.psu.p, L.dual ? [-0.55, 0.12, -1] : [-0.1, 0.16, 1], 4.6], cables: [[L.boardR - 20, by - 140, bz + 60], [0.55, 0.2, 1], 4.6], fans: [mid, [1.0, 0.1, 1.25], 9.4] };
    if (!F[cat]) return null; const [p, d, dist] = F[cat]; return { target: s(p), dir: new THREE.Vector3(...d).normalize(), dist };
  }
}
function support(vert, gp, gd, L, gs) {
  const B = new Builder(), m = metal('#2a2c30', 0.4);
  if (vert) { B.add(cbox(150, 5, 60, 1), m, { p: [gp[0] + 80, gp[1] - 10, gp[2] + 4] }); B.add(cbox(120, 14, 11, 1), plastic('#101113'), { p: [gp[0] + 88, gp[1] - 4, gp[2] + 8] }); B.add(cbox(76, 1.6, gp[2] - L.trayZ, 0.4), plastic('#18191c', 0.7), { p: [gp[0] + 90, gp[1] - 14, (gp[2] + L.trayZ) / 2] }); for (const x of [16, 144]) B.add(cbox(5, gp[1] - 10 - L.floor, 20, 1), m, { p: [gp[0] + x, (gp[1] - 10 + L.floor) / 2, gp[2] + 6] }); }
  else { const x = gp[0] + gd.L * gs - 26, y1 = gp[1] - gd.T * gs - 1, z = gp[2] + gd.H * gs * 0.62; B.add(cbox(12, y1 - L.floor, 12, 2), acrylic('#dfe8f2', 0.3), { p: [x, (y1 + L.floor) / 2, z] }); B.add(cbox(9, 1.8, 9, 0.5), ledMat('gpu'), { p: [x, L.floor + 5, z] }); B.add(cbox(34, 4, 30, 1.4), m, { p: [x, L.floor + 2, z] }); B.add(cbox(30, 4, 26, 1.4), m, { p: [x, y1 - 1, z] }); }
  return B.build('support');
}
