import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Files, KEY, MAX, cleanName, HOME } from '../src/os/files.js';
import { osSpec, cap } from '../src/os/spec.js';
import { DEFAULTS, sanitize, fix, randomBuild } from '../src/state.js';
import * as D from '../src/data/index.js';

const mem = (init) => { const m = new Map(init ? [[KEY, init]] : []); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); }, m }; };
test('สร้างโฟลเดอร์และโน้ต บันทึก แล้วอ่านกลับได้ครบ', () => {
  const st = mem(), f = new Files(st), a = f.add('documents', true, 'งาน').node, b = f.add(a.id, false).node; f.write(b.id, 'สวัสดี\nบรรทัดสอง'); const g = new Files(st);
  assert.equal(g.children('documents')[0].name, 'งาน'); assert.equal(g.children(a.id)[0].text, 'สวัสดี\nบรรทัดสอง'); assert.deepEqual(g.path(b.id).map((n) => n.name).slice(-2), ['งาน', 'โน้ตใหม่.txt']);
});
test('ชื่อซ้ำถูกเติมเลข และอักขระต้องห้ามถูกตัด', () => {
  const f = new Files(mem()); f.add('desktop', false, 'ก.txt'); assert.equal(f.add('desktop', false, 'ก.txt').node.name, 'ก (2).txt'); assert.equal(cleanName(' a/\\:*?"<>|b\u202e. '), 'ab'); assert.equal([...cleanName('😀'.repeat(200))].length, MAX.name);
  const n = f.add('desktop', false).node; assert.equal(f.rename(n.id, 'บันทึก').node.name, 'บันทึก.txt'); assert.ok(f.rename(n.id, '///').err);
});
test('ถังขยะ กู้คืน และลบถาวรพร้อมของข้างใน', () => {
  const f = new Files(mem()), a = f.add('music', true, 'x').node, b = f.add(a.id, false).node; f.remove(a.id); assert.equal(f.children('music').length, 0); assert.ok(f.inBin(b.id)); assert.ok(f.add(a.id, false).err); f.restore(a.id); assert.equal(f.children('music')[0].id, a.id); f.purge(a.id); assert.equal(f.nodes.size, 2, 'ของที่ไม่ได้อยู่ในถังลบถาวรไม่ได้'); f.remove(a.id); f.purge('bin'); assert.equal(f.nodes.size, 0);
});
test('โฟลเดอร์ระบบแก้ไม่ได้ และจำกัดจำนวน', () => {
  const f = new Files(mem()); for (const k of ['pc', 'windows', 'users', 'bin', 'ไม่มี', '__proto__', 'constructor']) assert.ok(f.add(k, true).err, k); f.remove('desktop'); f.purge('c'); assert.ok(f.get('desktop')); assert.deepEqual(f.children('me').map((n) => n.id), HOME);
  let r; for (let i = 0; i <= MAX.nodes; i++) r = f.add('c', true); assert.ok(r.err); assert.equal(f.nodes.size, MAX.nodes);
  const g = new Files(mem()); let p = 'c', e; for (let i = 0; i <= MAX.depth; i++) { e = g.add(p, true); if (e.node) p = e.node.id; } assert.ok(e.err);
});
test('ข้อมูลเสียหรือถูกแก้ไม่ทำให้พัง', () => {
  for (const t of ['', '{', 'null', '[]', '{"nodes":5}', '{"nodes":[null,1,{}],"prefs":7}']) assert.equal(new Files(mem(t)).nodes.size, 0);
  const N = (o) => ({ name: 'a', dir: true, parent: 'desktop', ...o }), f = new Files(mem(JSON.stringify({ nodes: [N({ id: 'n1', parent: 'n2' }), N({ id: 'n2', parent: 'n1' }), N({ id: 'desktop' }), N({ id: 'n3', parent: '__proto__' }), N({ id: 'n4', parent: 'windows' }), N({ id: 'n5', name: '<img src=x>' }), N({ id: 'n6', dir: false, text: 'x'.repeat(MAX.text + 9) }), N({ id: 'n7', parent: 'n6' })], prefs: { wall: 'x', dark: 1 } })));
  assert.deepEqual([...f.nodes.keys()], ['n5', 'n6']); assert.equal(f.get('n5').name, 'img src=x'); assert.equal(f.get('n6').text.length, MAX.text); assert.deepEqual(f.prefs, { wall: 'bloom', dark: false });
});
test('พื้นที่เต็มแล้วไม่ทิ้งข้อมูลเดิม', () => { const s = mem(), f = new Files(s), n = f.add('desktop', false).node; f.write(n.id, 'เดิม'); s.setItem = () => { throw new Error('full'); }; assert.ok(f.write(n.id, 'ใหม่').err); assert.equal(f.get(n.id).text, 'เดิม'); assert.ok(f.add('desktop', true).err); assert.equal(f.nodes.size, 1); });
test('สเปกในจอตรงกับเครื่องที่เลือกทุกโหมด', () => {
  const s = sanitize(JSON.parse(JSON.stringify(DEFAULTS))); s.ssd.size = '4TB'; s.ram.kit = '2x48'; let o = osSpec(s); assert.equal(cap(o.ssd.gb), '4 TB'); assert.equal(o.ram.gb, 96); assert.match(o.cpu.name, /^AMD Ryzen/);
  for (const l of D.LAPTOPS) { const q = sanitize({ ...JSON.parse(JSON.stringify(DEFAULTS)), mode: 'lap' }); q.lap.id = l.id; fix(q, 'laptop'); o = osSpec(q); assert.equal(cap(o.ssd.gb).replace(' ', ''), q.lap.ssd); assert.equal(o.ram.gb, q.lap.ram); assert.ok(o.gpu.name && o.cpu.cores && !/undefined|NaN/.test(JSON.stringify(o)), l.id); }
  for (let i = 0; i < 60; i++) assert.ok(!/undefined|null|NaN/.test(JSON.stringify(osSpec(randomBuild(s)))));
});
test('ไฟล์ในจอไม่แตะฐานข้อมูล และไม่แทรก HTML', () => { for (const n of readdirSync('src/os')) { const t = readFileSync(`src/os/${n}`, 'utf8'); assert.doesNotMatch(t, /innerHTML|insertAdjacentHTML|fetch\(|net\/api|document\.write/, n); } });
