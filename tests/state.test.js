import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as D from '../src/data/index.js';
import { DEFAULTS, sanitize, encode, decode, fix, power, PRESETS, applyPreset, randomBuild } from '../src/state.js';
import { computeLayout, radFits } from '../src/parts/layout.js';
import { VOICE, REC, REC_OF, LAP, lapVoice, trim, render, voiceOf } from '../src/core/keysound.js';
import { kbSpec } from '../src/parts/kb-layout.js';
import { computeSetup, deskNeed } from '../src/parts/setup-layout.js';

const copy = (o) => JSON.parse(JSON.stringify(o));
const compatible = (s) => {
  const cpu = D.byId(D.CPUS, s.cpu.id), board = D.byId(D.BOARDS, s.board.id), ram = D.byId(D.RAMS, s.ram.id);
  assert.equal(cpu.socket, board.socket); assert.equal(ram.ddr, board.ddr);
  assert.ok(D.cardsFor(D.byId(D.GPU_CHIPS, s.gpu.chip)).some((c) => c.id === s.gpu.card));
  assert.ok(D.byId(D.PSUS, s.psu.id).watts.includes(s.psu.watt));
};

test('รหัสสินค้าไม่ซ้ำ และทุกชิปมีการ์ดให้เลือก', () => {
  for (const k of ['CPUS', 'GPU_CHIPS', 'GPU_CARDS', 'BOARDS', 'RAMS', 'COOLERS', 'FANS', 'PSUS', 'SSDS', 'CASES', 'MONITORS', 'MICE', 'PADS', 'DESKS', 'KEYBOARDS', 'KEYCAPS', 'SWITCHES', 'SOUNDS']) assert.equal(new Set(D[k].map((x) => x.id)).size, D[k].length, k);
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

test('ชุดโต๊ะคอมวางพอดีทุกแบบ จอไม่ล้นโต๊ะและไม่ชนเครื่อง', () => {
  for (const m of D.MONITORS) for (const k of D.DESKS) for (const count of [1, 2]) for (const spot of ['right', 'left', 'floor']) {
    const s = copy(DEFAULTS); Object.assign(s.setup, { monitor: m.id, desk: k.id, count, spot }); fix(s, 'monitor'); const L = computeSetup(s), c = D.byId(D.CASES, s.case.id), id = `${m.id} ${k.id} ${count} ${spot}`;
    assert.ok(k.widths.includes(s.setup.deskW), id); assert.equal(s.setup.monitor, m.id);
    if (deskNeed(m, 1, 'floor', c) <= k.widths.at(-1)) assert.ok(s.setup.deskW >= deskNeed(m, s.setup.count, s.setup.spot, c), id);
    if (L.onDesk) for (const q of L.mons) assert.ok(Math.abs(q.p[0]) - L.fw / 2 * Math.cos(q.ry) >= c.dims[0] / 2, id);
    assert.ok(L.pad.w > 200 && L.pad.d > 150, id);
  }
});
test('ค่าชุดโต๊ะและสีแต่งเองที่ผิดถูกคัดทิ้ง', () => {
  const s = sanitize({ setup: { monitor: 'x', count: 99, spot: '__proto__', topHex: 'url(1)', monColor: 'red', deskW: 1e9, screen: 'http://x' }, tint: { gpu: { a: '#ff0000' }, ram: { a: 'expression()' }, evil: { a: '#ffffff' } } });
  assert.equal(s.setup.monitor, DEFAULTS.setup.monitor); assert.equal(s.setup.count, 1); assert.equal(s.setup.spot, 'right'); assert.equal(s.setup.topHex, DEFAULTS.setup.topHex); assert.equal(s.setup.monColor, ''); assert.equal(s.setup.screen, 'valley');
  assert.deepEqual(s.tint, { gpu: { a: '#ff0000', b: '#ff0000' } }); assert.deepEqual(decode(encode(s)), s);
});

test('ผังคีย์บอร์ดทุกขนาดไม่มีปุ่มซ้อนกัน และทุกรุ่นอ้างของที่มีจริง', () => {
  for (const id in D.LAYOUTS) { const l = D.LAYOUTS[id], ks = D.layoutKeys(id); assert.equal(new Set(ks.map((k) => k.code)).size, ks.length, id); for (const a of ks) { assert.ok(a.x >= 0 && a.x + a.w <= l.w + 1e-6 && a.y + a.h <= l.h + 1e-6, `${id} ${a.code}`); for (const b of ks) if (a !== b) assert.ok(a.x + a.w <= b.x + 1e-6 || b.x + b.w <= a.x + 1e-6 || a.y + a.h <= b.y + 1e-6 || b.y + b.h <= a.y + 1e-6, `${id} ${a.code} ${b.code}`); } for (const c of ['KeyA', 'Space', 'Enter', 'Escape', 'Backspace']) assert.ok(ks.some((k) => k.code === c), `${id} ${c}`); }
  for (const k of D.KEYBOARDS) { assert.ok(D.KEYCAPS.some((c) => c.id === k.caps) && D.SWITCHES.some((c) => c.id === k.sw) && D.LAYOUTS[k.layout], k.id); const s = copy(DEFAULTS); s.kb.id = k.id; assert.ok(kbSpec(s).keys.length > 55); }
  for (const w of D.SWITCHES) assert.ok(VOICE[w.snd], w.id); for (const x of D.SOUNDS) assert.ok(x.id === 'auto' || (x.lap ? VOICE[LAP[x.id]?.kind] : x.real ? VOICE[REC[x.id]] : VOICE[x.id]), x.id);
});
test('คีย์บอร์ดกับเมาส์วางบนโต๊ะได้ไม่ชนกันทุกขนาด', () => {
  for (const layout in D.LAYOUTS) for (const k of D.DESKS) for (const p of D.PADS) for (const spot of ['right', 'left', 'floor']) { const s = copy(DEFAULTS); s.kb.layout = layout; Object.assign(s.setup, { desk: k.id, pad: p.id, padSize: p.sizes[0], spot }); fix(s, 'keyboard'); const L = computeSetup(s), id = `${layout} ${k.id} ${p.id} ${spot}`, half = L.kb.w / 2; assert.ok(L.kb.p[0] - half >= L.rect[0] && L.mouse.p[0] + 34 <= L.rect[2], id); assert.ok(L.kb.p[0] + half < L.mouse.p[0] - 34, id); }
});
test('เสียงพิมพ์ทุกแบบเป็นค่าจริง มีเสียงดัง และจบภายในหนึ่งในสี่วินาที', () => {
  for (const k in VOICE) for (const part of ['down', 'up']) for (const size of [0, 1, 2]) { const { out, pk } = render(VOICE[k][part], { rate: 48000, size }); assert.ok(pk > 0.05 && out.every(Number.isFinite), `${k} ${part}`); assert.ok(Math.abs(out.at(-1)) < 0.01, k); }
  const s = copy(DEFAULTS), a = voiceOf(kbSpec(s), 'auto'); s.kb.plate = 'pc'; assert.ok(voiceOf(kbSpec(s), 'auto').tone < a.tone); assert.equal(voiceOf(kbSpec(s), 'thock').kind, 'thock');
});
test('ค่าคีย์บอร์ดจากภายนอกถูกคัดกรอง', () => {
  const s = sanitize({ kb: { id: 'nope', layout: 'constructor', a: 'red', vol: 9, sound: 'http://x', paint: { KeyA: '#FF0000', Evil: '#ffffff', KeyB: 'url(x)', __proto__: { KeyC: '#ffffff' } } } }); assert.equal(s.kb.id, DEFAULTS.kb.id); assert.equal(s.kb.layout, ''); assert.equal(s.kb.a, ''); assert.equal(s.kb.vol, 1); assert.equal(s.kb.sound, 'auto'); assert.deepEqual(s.kb.paint, { KeyA: '#ff0000' });
  for (const k of D.layoutKeys('full')) s.kb.paint[k.code] = '#aabbcc'; const t = encode(s); assert.ok(t.length < 8000, String(t.length)); assert.deepEqual(decode(t), s);
});

test('เสียงอัดจริงมีไฟล์ครบ แนบสัญญาอนุญาต และผูกกับสวิตช์ที่มีจริง', () => {
  assert.match(readFileSync('public/sounds/LICENSE.txt', 'utf8'), /MIT License[\s\S]*Thomas Lai/);
  for (const id in REC) { for (const n of ['d-0', 'd-1', 'd-2', 'd-3', 'd-4', 'u-any', ...(id === 'mxblue' ? [] : ['d-space', 'd-enter', 'd-backspace', 'u-space', 'u-enter', 'u-backspace'])]) assert.ok(existsSync(`public/sounds/${id}/${n}.wav`), `${id}/${n}`); assert.ok(D.SOUNDS.some((x) => x.id === id && x.real), id); }
  for (const id in REC_OF) assert.ok(D.SWITCHES.some((x) => x.id === id) && REC[REC_OF[id]], id);
  const s = copy(DEFAULTS); s.kb.sw = 'nk-cream'; assert.equal(voiceOf(kbSpec(s), 'auto').rec, 'cream'); assert.equal(voiceOf(kbSpec(s), 'mxblue').rec, 'mxblue'); assert.equal(voiceOf(kbSpec(s), 'thock').rec, '');
  const d = new Float32Array(1000); d[400] = 0.5; assert.equal(trim(d, 10000).out.length, 608); assert.equal(trim(d, 10000).pk, 0.5);
});

test('แป้นโน้ตบุ๊กทุกรุ่นมีเสียงเบากว่าคีย์บอร์ด และเลือกแบบอื่นได้', () => {
  for (const id in LAP) { assert.ok(REC[LAP[id].rec] && VOICE[LAP[id].kind] && LAP[id].soft.gain < 0.8, id); assert.ok(D.SOUNDS.some((x) => x.id === id && x.lap), id); } for (const x of D.SOUNDS.filter((y) => y.lap)) assert.ok(LAP[x.id], x.id);
  for (const m of D.LAPTOPS) assert.ok(lapVoice(m, 'auto').soft, m.id); for (const x of D.SOUNDS) { const v = lapVoice(D.LAPTOPS[0], x.id); assert.ok(VOICE[v.kind], x.id); } assert.equal(sanitize({ lap: { sound: 'http://x' } }).lap.sound, 'auto'); assert.equal(sanitize({ lap: { sound: 'laptick' } }).lap.sound, 'laptick');
});

/* ---------- โน้ตบุ๊กและ Mac ---------- */
test('โน้ตบุ๊กและ Mac ทุกรุ่นอ้างชิ้นส่วนที่มีจริง และเลือกสเปกได้เฉพาะที่มีขาย', () => {
  for (const k of ['LAPTOPS', 'LAP_CPUS', 'LAP_GPUS', 'APPLE_CHIPS', 'MACS']) assert.equal(new Set(D[k].map((x) => x.id)).size, D[k].length, k);
  for (const m of D.LAPTOPS) {
    for (const c of m.cpus) assert.ok(D.LAP_CPUS.some((x) => x.id === c), `${m.id} ${c}`); for (const c of m.gpus) assert.ok(D.LAP_GPUS.some((x) => x.id === c), `${m.id} ${c}`); for (const c of m.apple || []) assert.ok(D.APPLE_CHIPS.some((x) => x.id === c), `${m.id} ${c}`);
    const s = sanitize({ ...copy(DEFAULTS), mode: 'lap', lap: { id: m.id, cpu: 'm6', gpu: 'rtx-5050-laptop', ram: 7, ssd: 'x', color: 9 } }), q = s.lap; assert.equal(q.id, m.id); assert.ok((m.apple || m.cpus).includes(q.cpu) && (m.apple ? q.gpu === 'igp' : m.gpus.includes(q.gpu)) && m.ssds.includes(q.ssd) && m.colors[q.color], m.id); assert.ok((m.apple ? D.byId(D.APPLE_CHIPS, q.cpu).rams : m.rams).includes(q.ram), m.id); assert.ok(power(s).cap >= power(s).load, m.id); assert.deepEqual(decode(encode(s)), s);
  }
  for (const m of D.MACS) for (const chip of m.chips) { const s = sanitize({ mode: 'mac', mac: { id: m.id, chip, ram: 1e9, ssd: '512GB' } }); assert.equal(s.mac.chip, chip); assert.ok(D.byId(D.APPLE_CHIPS, chip).rams.includes(s.mac.ram) && D.macSsds(m, chip).includes(s.mac.ssd), `${m.id} ${chip}`); assert.ok(power(s).cap > power(s).load); }
});
test('ผังแป้นโน้ตบุ๊กไม่มีปุ่มซ้อนกันและพอดีกับตัวเครื่อง', () => {
  for (const id in D.LAP_LAYS) { const l = D.LAP_LAYS[id], ks = D.lapKeys(id); assert.equal(new Set(ks.map((k) => k.code)).size, ks.length, id); for (const a of ks) { assert.ok(a.x + a.w <= l.w + 1e-6 && a.y + a.h <= D.lapKbH(id) + 1e-6, `${id} ${a.code}`); for (const b of ks) if (a !== b) assert.ok(a.x + a.w <= b.x + 1e-6 || b.x + b.w <= a.x + 1e-6 || a.y + a.h <= b.y + 1e-6 || b.y + b.h <= a.y + 1e-6, `${id} ${a.code} ${b.code}`); } }
});
test('โหมดโน้ตบุ๊กและ Mac วางของบนโต๊ะได้ครบ ไม่ล้นและไม่ชนกัน', () => {
  const base = sanitize({}); const check = (s, id) => { fix(s, 'x'); const L = computeSetup(s), [x0, z0, x1, z1] = L.rect; assert.ok([L.cx, L.cz, ...L.mouse.p, ...L.pad.p].every(Number.isFinite), id); assert.ok(L.uw / 2 <= x1 + 1 && -L.uw / 2 >= x0 - 1, `${id} เครื่อง`); assert.ok(L.mouse.p[0] + 34 <= x1 && L.mouse.p[2] < z1, `${id} เมาส์`); if (L.kb) { assert.ok(L.kb.p[0] - L.kb.w / 2 >= x0, `${id} แป้น`); assert.ok(L.kb.p[2] + L.kb.d / 2 <= z1, `${id} แป้นหน้า`); if (s.mode === 'lap') assert.ok(L.kb.p[2] - L.kb.d / 2 >= L.ud / 2 - 1, `${id} แป้นชนเครื่อง ${L.kb.p[2] - L.kb.d / 2 - L.ud / 2}`); } if (s.mode === 'lap') assert.ok(-L.ud / 2 >= z0 - 1, `${id} หลังเครื่องล้น`); };
  for (const k of D.DESKS) for (const on of [true, false]) for (const padSize of ['s', 'l', 'xl']) { for (const m of D.LAPTOPS) { const s = copy(base); s.mode = 'lap'; s.lap.id = m.id; s.setup.desk = k.id; s.setup.padSize = padSize; s.kb.on = on; check(s, `${m.id} ${k.id} ${on} ${padSize}`); } for (const m of D.MACS) for (const o of D.MONITORS) { const s = copy(base); s.mode = 'mac'; s.mac.id = m.id; s.mac.display = o.id; s.setup.desk = k.id; s.kb.on = on; check(s, `${m.id} ${k.id} ${o.id}`); } }
});
