import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { cleanBy, clip, rowsOf, BY_MAX, SITE } from '../src/ui/card.js';

test('ชื่อบนการ์ดถูกตัดอักขระแปลกและจำกัดความยาว', () => { assert.equal(cleanBy('  สม\u202Eชาย\n\u0000x '), 'สม ชาย x'); assert.equal([...cleanBy('😀'.repeat(99))].length, BY_MAX); assert.equal(cleanBy(null), ''); });
test('ข้อความยาวถูกย่อให้พอดีความกว้าง', () => { const m = (t) => t.length; assert.equal(clip(m, 'สั้น', 10), 'สั้น'); const t = clip(m, 'G.Skill Trident Z5 RGB 64 GB', 12); assert.ok(t.length <= 12 && t.endsWith('…')); });
test('การ์ดไม่แสดงชื่อเครื่องซ้ำกับหัวเรื่อง', () => assert.deepEqual(rowsOf([['เคส', 'a'], ['ซีพียู', 'b'], ['แรม', 'c']], 1), [['ซีพียู', 'b']]));
test('หน้าเว็บมีข้อมูลสำหรับแชร์ลิงก์ และภาพมีขนาดตรง', () => {
  const t = readFileSync('index.html', 'utf8'); for (const k of ['og:title', 'og:description', 'og:url', 'og:image:alt', 'twitter:card']) assert.ok(t.includes(`"${k}"`), k); assert.ok(t.includes(`content="https://${SITE}/og.jpg"`)); assert.ok(existsSync('public/og.jpg'));
  const b = readFileSync('public/og.jpg'); assert.ok(b.length < 3e5); let i = 2; while (b[i + 1] < 0xc0 || b[i + 1] > 0xc2) i += 2 + b.readUInt16BE(i + 2); assert.deepEqual([b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)], [1200, 630]);
});
