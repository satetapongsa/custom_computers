import * as THREE from 'three';
import { Builder, cbox, revolve, disc, pipe, extr, rrect, circHole, bladesGeo, plane } from '../core/builder.js';
import { plastic, rubber, label, metal, screenMat, isLight, shade, mesh, dark } from '../core/materials.js';
import { ledMat } from '../core/led.js';
import { lcdTexture } from '../core/lcd.js';

/* พัดลมเคส 120×120×25 มม. หน้าสวยหันไปทาง +z คืนชิ้นส่วนสำหรับวาดซ้ำแบบอินสแตนซ์ */
export function fanParts(fan, { color = 'black', zone = 'fans' } = {}) {
  const white = color === 'white' && fan.white !== false;
  const body = color === 'custom' || !white ? fan.body : '#eceef1';
  const blade = fan.glow ? fan.blade : white ? '#f4f5f7' : fan.blade;
  const F = new Builder(), R = new Builder();
  const pl = plastic(body, 0.5), solid = ['infinity', 'edge', 'lcd', 'dual'].includes(fan.led);
  const hole = 57.2, L = fan.led, strip = ledMat(zone), hubR = L === 'none' ? 19 : 22;
  const outline = (w, r, hr) => { const s = rrect(w, w, r); s.holes.push(circHole(hr)); return s; };
  const screws = (s) => { for (const a of [-1, 1]) for (const b of [-1, 1]) s.holes.push(circHole(2.2, a * 52.5, b * 52.5)); return s; };
  if (solid) {
    F.add(extr(outline(120, 5, hole), 21, 1, 28), pl, { p: [0, 0, -10.5] });
    F.add(extr(screws(outline(119, 7, hole + (L === 'dual' ? 0 : 0.4))), 2, 0.6, 28), pl, { p: [0, 0, 10.5] });
    F.add(extr(screws(outline(119, 7, hole)), 2, 0.6, 28), pl, { p: [0, 0, -12.5] });
  } else {
    F.add(extr(screws(outline(120, 8, hole)), 4.5, 0.8, 28), pl, { p: [0, 0, 8] });
    F.add(extr(screws(outline(120, 8, hole)), 4.5, 0.8, 28), pl, { p: [0, 0, -12.5] });
    F.add(revolve([[hole + 2.4, -8], [hole + 2.4, 8]], 48), pl);
    for (const a of [-1, 1]) for (const b of [-1, 1]) F.add(disc(4, 16, 0.2, 12), pl, { p: [a * 52.5, b * 52.5, -8] });
  }
  F.add(revolve([[hole, 12], [hole, -12]], 56), plastic(shade(body, isLight(body) ? 0.92 : 0.8), 0.4));
  // แผ่นยางกันสั่นและสกรู
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    if (L === 'none' || L === 'hub' || L === 'ring') F.add(extr(rrect(13, 13, 3), 1, 0.3, 4), rubber(), { p: [a * 52.4, b * 52.4, 12.1] });
    F.add(disc(3.1, 1.4, 0.5, 10), metal(isLight(body) ? '#c9ccd1' : '#26272a', 0.4), { p: [a * 52.5, b * 52.5, 12.6] });
  }
  // แกนมอเตอร์และก้านยึดด้านหลัง
  F.add(disc(hubR + 1, 3, 0.8), pl, { p: [0, 0, -12.5] });
  const nS = L === 'none' ? 4 : 5;
  for (let i = 0; i < nS; i++) { const a = i / nS * Math.PI * 2 + 0.4; F.add(cbox(hole - hubR + 4, 4.2, 3, 0.8), pl, { p: [Math.cos(a) * (hole + hubR) / 2, Math.sin(a) * (hole + hubR) / 2, -11], r: [0, 0, a + 0.12] }); }
  const lbB = label(fan.brand.toUpperCase(), isLight(body) ? '#4a4d54' : '#c6c9d0', { size: 48 });
  F.add(plane(30, 30 / lbB.ratio), lbB.mat, { p: [0, 0, -12.7], r: [0, Math.PI, 0] });

  // ไฟบนเฟรม
  const ringLed = (r0, r1, z, h = 1.2, seg = 64) => F.add(revolve([[r1, z], [r1, z + h], [r0, z + h], [r0, z]], seg), strip, { led: 'uv' });
  if (L === 'ring') { ringLed(50.5, 56.6, 10.6, 2); }
  if (L === 'dual') { ringLed(54, 58.3, 11.4, 1.4); ringLed(54, 58.3, -12.9, 1); ringLed(hubR + 1.2, hubR + 3.6, 9.4, 1.6, 40); F.add(pipe(hubR + 0.4, hubR + 1.2, 4, 10.6, 32), pl); }
  if (L === 'infinity' || L === 'edge' || L === 'lcd') {
    const wide = L === 'edge' ? 5.4 : 3.2;
    for (const s of [-1, 1]) {
      F.add(cbox(1.6, 112, L === 'infinity' ? 15 : 7, 0.5), L === 'infinity' ? dark() : strip, { p: [s * 60, 0, 0], led: 'y' });
      F.add(cbox(wide, 112, 1.6, 0.6), strip, { p: [s * (59.5 - wide / 2), 0, 12.2], led: 'y' });
      F.add(cbox(wide * 0.7, 112, 1.4, 0.5), strip, { p: [s * (59.5 - wide / 2), 0, -12.4], led: 'y' });
      if (L === 'infinity') for (let i = 0; i < 3; i++) for (const k of [-1, 1]) F.add(cbox(0.9, 108 - i * 9, 0.8, 0.2), ledMat(zone, 'strip', { gain: [2.2, 1.1, 0.5][i] }), { p: [s * (60.4 + (2 - i) * 0.15), 0, k * (6.4 - i * 2)], led: 'y' });
    }
    if (L !== 'edge') for (const s of [-1, 1]) F.add(cbox(104, 1.4, 1.2, 0.4), strip, { p: [0, s * 58.6, 12.2], led: 'x' });
  }
  // ใบพัด
  const count = fan.blades, bg = bladesGeo({ hub: hubR - 1, tip: L === 'ring' ? 49.5 : fan.ringBlade ? 53 : 55.4, count, depth: 19, sweep: 0.5, fill: count <= 7 ? 0.9 : 0.84, dir: -1 });
  const glowBlade = L === 'blade' || fan.glow;
  R.add(bg, glowBlade ? ledMat(zone, 'blade', { gain: L === 'blade' ? 0.95 : 0.6 }) : plastic(blade, 0.35), { led: 0.5 });
  if (fan.ringBlade) R.add(revolve([[53, -8], [54.6, -8], [54.6, 8], [53, 8], [53, -8]], 56), glowBlade ? ledMat(zone, 'blade', { gain: 0.8 }) : plastic(blade, 0.35), { led: 'uv' });
  const capCol = glowBlade ? (white ? '#eceef1' : '#17181b') : fan.blade === '#6b3f2e' ? '#6b3f2e' : white ? '#eceef1' : '#1a1b1e';
  R.add(revolve([[0, -9], [hubR, -9], [hubR, 6.5], [hubR - 2.5, 9], [0, 9]], 40), plastic(capCol, 0.32));
  if (L === 'hub' || L === 'dual') R.add(revolve([[hubR - 3, 9.05], [hubR - 3, 9.7], [hubR - 6, 9.7], [hubR - 6, 9.05]], 40), ledMat(zone, 'strip', { gain: 1.5 }), { led: 'uv' });
  if (L === 'infinity') { for (let i = 0; i < 4; i++) { const r = hubR - 2 - i * 4; R.add(revolve([[r, 9.05], [r, 9.4 - i * 0.05], [r - 1.3, 9.4 - i * 0.05], [r - 1.3, 9.05]], 40), ledMat(zone, 'strip', { gain: [2.2, 1.2, 0.65, 0.3][i] }), { led: 'uv' }); } }
  if (L === 'lcd') { F.add(disc(hubR + 6, 2, 0.8, 40), pl, { p: [0, 0, 11] }); F.add(plane((hubR + 2) * 1.5, (hubR + 2) * 1.5), screenMat(lcdTexture), { p: [0, 0, 13.1] }); }
  else if (L !== 'infinity') { const lb = label(fan.brand.toUpperCase(), isLight(capCol) ? '#3a3d44' : '#e4e6ea', { size: 48 }); const w = Math.min(22, 11 * lb.ratio); R.add(plane(w, w / lb.ratio), lb.mat, { p: [0, 0, 9.8] }); }
  return { frame: F.parts(), rotor: R.parts() };
}

const spinM = new THREE.Matrix4(), base = new THREE.Matrix4(), out = new THREE.Matrix4(), pos = new THREE.Vector3(), one = new THREE.Vector3();
/* ชุดพัดลมทั้งหมดในเครื่อง: หนึ่งคำสั่งวาดต่อหนึ่งวัสดุ ไม่ว่าพัดลมจะมีกี่ตัว */
export class FanSet {
  constructor(parts, slots, name = 'fans') {
    this.group = new THREE.Group(); this.group.name = name; this.slots = slots.map((s) => ({ ...s, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(...s.r)), phase: s.p[0] * 0.13 + s.p[1] * 0.07 }));
    const inst = (l) => l.map(({ geo, mat }) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, slots.length)); m.count = slots.length; m.frustumCulled = false; if (mat.userData.order) m.renderOrder = mat.userData.order; m.matrixAutoUpdate = false; this.group.add(m); return m; });
    this.frames = inst(parts.frame); this.rotors = inst(parts.rotor);
    this.angle = 0; this.ex = -1;
  }
  tick(dt, speed, explode = 0) {
    this.angle -= dt * speed;
    const moved = Math.abs(explode - this.ex) > 1e-4;
    this.slots.forEach((s, i) => {
      const d = s.ex || [0, 0, 0];
      pos.set(s.p[0] + d[0] * explode, s.p[1] + d[1] * explode, s.p[2] + d[2] * explode);
      base.compose(pos, s.q, one.setScalar(s.s || 1));
      if (moved) for (const f of this.frames) f.setMatrixAt(i, base);
      spinM.makeRotationZ((this.angle + s.phase) * (s.dir || 1));
      out.multiplyMatrices(base, spinM);
      for (const r of this.rotors) r.setMatrixAt(i, out);
    });
    if (moved) { this.ex = explode; for (const f of this.frames) { f.instanceMatrix.needsUpdate = true; f.boundingSphere = null; } }
    for (const r of this.rotors) r.instanceMatrix.needsUpdate = true;
  }
}
/* โครงเหล็กกันนิ้ว */
export function grille(b, r, mat, z = 0) {
  for (let i = 1; i <= 6; i++) b.add(new THREE.TorusGeometry(r * i / 6.2, 0.8, 5, 40), mat, { p: [0, 0, z] });
  for (let i = 0; i < 4; i++) b.add(cbox(r * 1.98, 1.6, 1.6, 0.4), mat, { p: [0, 0, z - 0.8], r: [0, 0, i * Math.PI / 4] });
}
export { mesh };
