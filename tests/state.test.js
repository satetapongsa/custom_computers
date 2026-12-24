import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../src/data/index.js';
import { DEFAULTS, sanitize, encode, decode, fix, power, PRESETS, applyPreset, randomBuild } from '../src/state.js';
import { computeLayout, radFits } from '../src/parts/layout.js';

const copy = (o) => JSON.parse(JSON.stringify(o));
const compatible = (s) => {
  const cpu = D.byId(D.CPUS, s.cpu.id), board = D.byId(D.BOARDS, s.board.id), ram = D.byId(D.RAMS, s.ram.id);
  assert.equal(cpu.socket, board.socket); assert.equal(ram.ddr, board.ddr);
  assert.ok(D.cardsFor(D.byId(D.GPU_CHIPS, s.gpu.chip)).some((c) => c.id === s.gpu.card));
  assert.ok(D.byId(D.PSUS, s.psu.id).watts.includes(s.psu.watt));
};

test('รหัสสินค้าไม่ซ้ำ และทุกชิปมีการ์ดให้เลือก', () => {
  for (const k of ['CPUS', 'GPU_CHIPS', 'GPU_CARDS', 'BOARDS', 'RAMS', 'COOLERS', 'FANS', 'PSUS', 'SSDS', 'CASES']) assert.equal(new Set(D[k].map((x) => x.id)).size, D[k].length, k);
  for (const c of D.GPU_CHIPS) assert.ok(D.cardsFor(c).length, c.id);
});
test('ค่าเริ่มต้นเปิดที่ 120 เฟรมและไม่ถูกแก้', () => { const s = sanitize(copy(DEFAULTS)); assert.deepEqual(s, DEFAULTS); assert.equal(s.view.fps, 120); });
test('ลิงก์แชร์ไปกลับได้ค่าเดิม รวมข้อความไทย', () => { const s = sanitize({ ...copy(DEFAULTS), cooler: { ...DEFAULTS.cooler, text: 'เล่นเกม' } }); assert.deepEqual(decode(encode(s)), s); });
test('ลิงก์เสียหรือค่าอันตรายไม่ทำให้พัง', () => {
  for (const t of ['', '%%%', 'e30x', 'a'.repeat(9000), null, 5]) assert.equal(decode(t), null);
  const s = sanitize({ case: { id: '<img src=x>', hex: 'red;}' }, cpu: 'x', fans: { rpm: Infinity, at: [] }, rgb: { all: { a: 'url(x)', speed: 1e9 }, zones: { __proto__: { mode: 'x' }, bad: {} } }, cooler: { text: 'x'.repeat(999) }, view: { fps: 9999 }, extra: 1 });
  assert.equal(s.case.id, DEFAULTS.case.id); assert.equal(s.case.hex, DEFAULTS.case.hex); assert.equal(s.rgb.all.a, DEFAULTS.rgb.all.a); assert.equal(s.rgb.all.speed, 3); assert.equal(s.cooler.text.length, 16); assert.equal(s.view.fps, 120); assert.ok(!('extra' in s)); assert.ok(!('bad' in s.rgb.zones));
  for (const x of [null, [], 'a', 1]) assert.deepEqual(sanitize(x), sanitize({}));
});
test('เลือกซีพียูหรือบอร์ดใดก็ได้ชุดที่ใส่ด้วยกันได้', () => {
  for (const c of D.CPUS) { const s = copy(DEFAULTS); s.cpu.id = c.id; fix(s, 'cpu'); assert.equal(s.cpu.id, c.id); compatible(s); }
  for (const b of D.BOARDS) { const s = copy(DEFAULTS); s.board.id = b.id; fix(s, 'board'); assert.equal(s.board.id, b.id); compatible(s); }
  for (const r of D.RAMS) { const s = copy(DEFAULTS); s.ram.id = r.id; fix(s, 'ram'); assert.equal(s.ram.id, r.id); compatible(s); }
});
test('ชุดสำเร็จและการสุ่มใส่กันได้จริง ชุดสำเร็จใช้รหัสที่มีอยู่', () => {
  for (const p of PRESETS) { const s = applyPreset(p); compatible(s); for (const k in p.s) if (p.s[k].id) assert.equal(s[k].id, p.s[k].id, `${p.name} ${k}`); assert.ok(power(s).load < s.psu.watt, p.name); }
  for (let i = 0; i < 300; i++) compatible(randomBuild(copy(DEFAULTS)));
});
test('ทุกเคสวางชิ้นส่วนอยู่ในตัวถังและพิกัดเป็นตัวเลขจริง', () => {
  const at = DEFAULTS.fans.at;
  for (const c of D.CASES) for (const size of [240, 280, 360, 420]) for (const spot of radFits(c, size)) {
    const L = computeLayout(c, D.byId(D.BOARDS, DEFAULTS.board.id), D.byId(D.COOLERS, DEFAULTS.cooler.id), { radSize: size, radSpot: spot, fans: at });
    for (const f of L.fans) { assert.ok(f.p.every(Number.isFinite), c.id); assert.ok(Math.abs(f.p[0]) <= L.D / 2 && f.p[1] > 0 && f.p[1] < L.H + L.foot && Math.abs(f.p[2]) <= L.W / 2, `${c.id} ${f.at}`); }
  }
});
