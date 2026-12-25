import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { createApp, publicBuild } from '../server/handlers.js';
import { checkName, nameKey } from '../src/net/names.js';
import { sha256, solve } from '../src/net/pow.js';
import { score, card } from '../src/score.js';
import { DEFAULTS, sanitize } from '../src/state.js';
import * as D from '../src/data/index.js';

const copy = (o) => JSON.parse(JSON.stringify(o)), schema = readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'), pg = new PGlite(); await pg.exec(schema); await pg.exec(schema);
const db = async (t, p) => (await pg.query(t, p)).rows, app = createApp({ db, secret: 'test', bits: 4 }), H = 'site.test';
let ipN = 0; const newIp = () => `10.0.${ipN >> 8}.${ipN++ & 255}`;
/* ผู้ใช้จำลองหนึ่งคน มีคุกกี้และไอพีของตัวเอง */
function user(ip = newIp()) {
  const u = { cookie: '', async call(method, path, data, h = {}) { const r = await app(new Request(`https://${H}/api/${path}`, { method, headers: { host: H, origin: `https://${H}`, 'x-real-ip': ip, ...(data !== undefined ? { 'content-type': 'application/json' } : {}), ...(u.cookie ? { cookie: u.cookie } : {}), ...h }, ...(data !== undefined ? { body: typeof data === 'string' ? data : JSON.stringify(data) } : {}) })), c = r.headers.get('set-cookie'); if (c) { u.cookie = c.split(';')[0]; u.raw = c; } return { s: r.status, d: await r.json(), h: r.headers }; },
    async pow() { const { d } = await u.call('GET', 'challenge'); return { c: d.c, n: await solve(d.c, d.bits) }; }, async publish(name, mode = 'pc', build = DEFAULTS) { return u.call('POST', 'profile', { name, mode, build, pow: await u.pow() }); } }; return u;
}

test('กติกาชื่อ ความยาว อักขระ และชื่อที่หน้าตาคล้ายกัน', () => {
  for (const n of ['abcd', 'สมชาย', 'น้ำใส', 'Pro_Gamer-99', 'a'.repeat(30)]) assert.ok(checkName(n).key, n);
  for (const n of ['abc', '', '    ', 'a'.repeat(31), '<b>hi</b>', 'a\u200bbcd', 'аdmin1', 'admin', 'Adm1n', 'a...', 'ก่่่่่่', "x' or 1=1", null, {}, 5, 'x'.repeat(9999)]) assert.ok(checkName(n).error, String(n).slice(0, 20));
  assert.equal(nameKey('Cool Guy'), nameKey('c00l_guy')); assert.equal(checkName('  ab   cd ').name, 'ab cd');
});
test('แฮชตรงกับมาตรฐานทุกความยาว', () => { for (const n of [0, 1, 55, 56, 63, 64, 65, 119, 120, 200]) { const t = 'q'.repeat(n); assert.equal(Buffer.from([...sha256(t)].map((x) => x.toString(16).padStart(8, '0')).join(''), 'hex').toString('hex'), createHash('sha256').update(t).digest('hex')); } });
test('ทุกรุ่นมีคะแนนและข้อความย่อครบ', () => {
  const ok = (s) => { const v = score(s), c = card(s); assert.ok(Number.isInteger(v) && v > 0, `${s.mode} ${v}`); assert.ok(!/undefined|NaN|null/.test(JSON.stringify(c)), JSON.stringify(c)); assert.equal(c.sw.length, 3); for (const x of c.sw) assert.match(x, /^#[0-9a-f]{6}$/i); };
  for (const m of D.LAPTOPS) ok(sanitize({ mode: 'lap', lap: { id: m.id } })); assert.equal(sanitize({ mode: 'mac', setup: { monitor: 'apple-studio-display' } }).mode, 'pc'); for (const g of D.GPU_CHIPS) ok(sanitize({ ...copy(DEFAULTS), gpu: { chip: g.id } })); for (const c of D.CPUS) ok(sanitize({ ...copy(DEFAULTS), cpu: { id: c.id } }));
});
test('เผยแพร่ ดู แก้ชื่อ และลบ', async () => {
  const a = user(), r = await a.publish('Somchai PC'); assert.equal(r.s, 200, JSON.stringify(r.d)); assert.match(r.d.code, /^([0-9A-F]{5}-){5}[0-9A-F]{5}$/); assert.match(a.raw, /HttpOnly; SameSite=Strict; Secure/);
  assert.deepEqual((await a.call('GET', 'me')).d, { name: 'Somchai PC', modes: ['pc'] }); const p = (await user().call('GET', 'profile?name=somchai_pc')).d; assert.equal(p.name, 'Somchai PC'); assert.equal(p.mine, false); assert.equal(p.builds[0].mode, 'pc'); assert.ok(!/hash|token/.test(JSON.stringify(p)));
  const two = await a.call('POST', 'profile', { name: 'Somchai Pro', mode: 'lap', build: { lap: { ram: 64 } } }); assert.equal(two.s, 200); assert.equal(two.d.code, undefined); assert.equal((await a.call('GET', 'profile?name=Somchai Pro')).d.builds.length, 2);
  assert.equal((await a.call('DELETE', 'profile', { mode: 'lap' })).s, 200); assert.deepEqual((await a.call('GET', 'me')).d.modes, ['pc']); assert.equal((await a.call('DELETE', 'profile', {})).s, 200); assert.equal((await a.call('GET', 'profile?name=Somchai Pro')).s, 404);
});
test('ชื่อซ้ำไม่ได้ แม้ส่งพร้อมกัน', async () => {
  const us = Array.from({ length: 6 }, () => user()), rs = await Promise.all(us.map((u, i) => u.publish(['Racer One', 'racer_one', 'RACER ONE', 'Racer 0ne', 'racer.one', 'RacerOne'][i]))); assert.equal(rs.filter((r) => r.s === 200).length, 1); assert.equal(rs.filter((r) => r.s === 409).length, 5);
  const b = user(); assert.equal((await b.publish('Another Guy')).s, 200); assert.equal((await b.call('POST', 'profile', { name: 'RacerOne', mode: 'pc', build: {} })).s, 409);
});
test('คนอื่นแก้หรือลบแทนไม่ได้', async () => {
  const a = user(); await a.publish('Owner Here'); const x = user(); assert.equal((await x.call('DELETE', 'profile', {})).s, 401); x.cookie = `${a.cookie.slice(0, -3)}AAA`; assert.equal((await x.call('DELETE', 'profile', {})).s, 401); assert.equal((await x.call('GET', 'me')).d.name, null);
  for (const h of [{ origin: 'https://evil.test' }, { origin: '' }, { origin: 'null' }, { 'sec-fetch-site': 'cross-site' }]) assert.equal((await a.call('DELETE', 'profile', {}, h)).s, 403); assert.equal((await a.call('DELETE', 'profile', '{}', { 'content-type': 'text/plain' })).s, 415); assert.equal((await a.call('GET', 'me')).d.name, 'Owner Here');
});
test('บอทไม่ผ่าน: ไม่มีคำตอบ คำตอบปลอม ใช้ซ้ำ หมดอายุ และช่องดัก', async () => {
  const u = user(), send = (pow, x = {}) => u.call('POST', 'profile', { name: 'Robot Four', mode: 'pc', build: {}, pow, ...x }); assert.equal((await send()).s, 400); const p = await u.pow(); assert.equal((await send({ c: p.c.replace('.4.', '.0.'), n: 0 })).s, 400); assert.equal((await send({ c: p.c, n: -1 })).s, 400); assert.equal((await send(p, { hp: 'x' })).s, 400);
  assert.equal((await send(p)).s, 200); const v = user(); assert.equal((await v.call('POST', 'profile', { name: 'Robot Five', mode: 'pc', build: {}, pow: p })).s, 400);
  const late = createApp({ db, secret: 'test', bits: 4, now: () => Date.now() + 7e5 }), q = await v.pow(), r = await late(new Request(`https://${H}/api/profile`, { method: 'POST', headers: { host: H, origin: `https://${H}`, 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Robot Six', mode: 'pc', build: {}, pow: q }) })); assert.equal(r.status, 400);
});
test('จำกัดจำนวนโปรไฟล์และคำขอต่อไอพี', async () => {
  const ip = newIp(), out = []; for (let i = 0; i < 8; i++) out.push((await user(ip).publish(`Farm Num ${'abcdefgh'[i]}`)).s); assert.deepEqual(out, [200, 200, 200, 200, 200, 200, 429, 429]); const u = user(); let last; for (let i = 0; i < 61; i++) last = await u.call('GET', 'challenge'); assert.equal(last.s, 429); assert.equal(last.h.get('retry-after'), '60');
  const { rows } = await pg.query('select k from rate'); assert.ok(!rows.some((r) => r.k.includes('10.0.')));
});
test('ข้อมูลอันตรายถูกล้าง และคำสั่ง SQL แทรกไม่ได้', async () => {
  const u = user(), r = await u.publish('Clean Data', 'pc', { ...copy(DEFAULTS), case: { id: "'; drop table profiles; --", hex: '#zzz' }, cooler: { ...DEFAULTS.cooler, text: '<img onerror=x>' }, junk: 'x'.repeat(500), __proto__: { a: 1 } }); assert.equal(r.s, 200); const b = (await u.call('GET', 'profile?name=Clean Data')).d.builds[0].build; assert.ok(!('junk' in b)); assert.ok(!('view' in b)); assert.equal(b.case.id, DEFAULTS.case.id);
  for (const q of ["'; drop table builds; --", '%', '_', '\\', '%25%27']) assert.equal((await u.call('GET', `board?mode=pc&q=${encodeURIComponent(q)}`)).s, 200); assert.equal((await u.call('GET', 'board?sort=__proto__&mode=constructor&page=-9')).s, 200); assert.equal((await u.call('GET', 'board?sort=id;drop table likes')).s, 200);
  assert.equal((await u.call('POST', 'profile', 'x'.repeat(20000))).s, 413); assert.equal((await u.call('POST', 'profile', '[1]')).s, 400); assert.equal((await u.call('POST', 'profile', '{bad')).s, 400); assert.equal((await u.call('PUT', 'profile', {})).s, 405); assert.equal((await u.call('GET', 'nothing')).s, 404); assert.equal((await u.call('GET', 'toString')).s, 404);
  const s = publicBuild({ scene: { id: 'photo' }, setup: { screen: 'image' }, cooler: { lcd: 'image' } }, 'pc'); assert.ok(s.scene.id !== 'photo' && s.setup.screen !== 'image' && s.cooler.lcd !== 'image');
});
test('ถูกใจได้ครั้งเดียว ยกเลิกได้ และกดให้ตัวเองไม่ได้', async () => {
  const a = user(); await a.publish('Liked One'); const b = user(), like = (u, on, pow) => u.call('POST', 'like', { name: 'Liked One', mode: 'pc', on, pow }); assert.equal((await like(b, true)).s, 428); assert.deepEqual((await like(b, true, await b.pow())).d, { likes: 1, liked: true }); assert.equal((await like(b, true)).d.likes, 1);
  assert.equal((await b.call('GET', 'profile?name=Liked One')).d.builds[0].liked, true); assert.equal((await like(a, true)).s, 403); assert.deepEqual((await like(b, false)).d, { likes: 0, liked: false }); assert.equal((await like(b, false)).d.likes, 0);
});
test('รหัสกู้คืนย้ายเครื่องได้ และคุกกี้เก่าใช้ไม่ได้', async () => {
  const a = user(), { d } = await a.publish('Moving House'), b = user(); assert.equal((await b.call('POST', 'me', { code: 'AAAAA', pow: await b.pow() })).s, 404); assert.equal((await b.call('POST', 'me', { code: d.code.toLowerCase(), pow: await b.pow() })).d.name, 'Moving House'); assert.equal((await b.call('GET', 'me')).d.name, 'Moving House'); assert.equal((await a.call('GET', 'me')).d.name, null);
});
test('เรียงอันดับและแบ่งหน้า', async () => {
  for (let i = 0; i < 24; i++) await user().publish(`Sorter ${'abcdefghjkmnpqrstuvwxyz'[i % 23]}${i}k`, 'lap', { lap: { id: D.LAPTOPS[i % D.LAPTOPS.length].id } }); const u = user(), p0 = (await u.call('GET', 'board?mode=lap&sort=score')).d, p1 = (await u.call('GET', 'board?mode=lap&sort=score&page=1')).d; assert.equal(p0.items.length, 20); assert.equal(p0.more, true); assert.equal(p1.more, false); const v = [...p0.items, ...p1.items].map((x) => x.score); assert.deepEqual(v, [...v].sort((a, b) => b - a)); assert.equal(new Set([...p0.items, ...p1.items].map((x) => x.name)).size, v.length); assert.ok((await u.call('GET', 'board?mode=lap&q=sorter a')).d.items.length >= 1);
  await u.publish('Mixed One', 'pc', {}); const mix = (await u.call('GET', 'board?sort=new')).d.items; assert.equal(mix[0].mode, 'pc'); assert.ok(new Set(mix.map((x) => x.mode)).size > 1);
});
test('ไม่มีฐานข้อมูลหรือฐานข้อมูลล่ม ไม่เปิดเผยรายละเอียด', async () => {
  const get = async (o) => { const r = await createApp({ secret: 'x', ...o })(new Request(`https://${H}/api/board`)); return [r.status, await r.text()]; }, log = console.error; console.error = () => {}; assert.equal((await get({ db: null }))[0], 503); const [s, t] = await get({ db: async () => { throw new Error('password=hunter2'); } }); console.error = log; assert.equal(s, 500); assert.ok(!t.includes('hunter2'));
});
