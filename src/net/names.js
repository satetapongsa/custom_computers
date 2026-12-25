/* กติกาชื่อ ใช้ทั้งหน้าเว็บและเซิร์ฟเวอร์ เซิร์ฟเวอร์เป็นคนตัดสินเสมอ */
export const NAME_MIN = 4, NAME_MAX = 30;
const OK = /^[a-z0-9ก-ฮะ-ฺเ-๎๐-๙ _.-]+$/i, MARKS = /[ัิ-ฺ็-๎]{3,}|^[ะ-ฺๅ็-๎]/, RESERVED = new Set(['admin', 'administrator', 'root', 'system', 'support', 'staff', 'moderator', 'official', 'owner', 'null', 'undefined', 'แอดมิน', 'ผู้ดูแล', 'ผู้ดูแลระบบ', 'ทีมงาน']);
/* ตัวที่หน้าตาคล้ายกันนับเป็นตัวเดียวกัน กันการปลอมชื่อ */
const LIKE = { 0: 'o', 1: 'l', i: 'l', 3: 'e', 5: 's', '๐': 'o' };
const THAI_NUM = '๐๑๒๓๔๕๖๗๘๙';
export function nameKey(name) { return [...name.toLowerCase().replace(/ํา/g, 'ำ').replace(/เเ/g, 'แ').replace(/[ _.-]+/g, '')].map((c) => LIKE[c] ?? (THAI_NUM.includes(c) ? LIKE[THAI_NUM.indexOf(c)] ?? String(THAI_NUM.indexOf(c)) : c)).join(''); }
export function checkName(raw) {
  if (typeof raw !== 'string' || raw.length > 200) return { error: 'ใส่ชื่อก่อน' }; const name = raw.normalize('NFC').replace(/ํา/g, 'ำ').replace(/เเ/g, 'แ').trim().replace(/ {2,}/g, ' '), n = [...name].length;
  if (!OK.test(name || 'a')) return { error: 'ใช้ได้เฉพาะไทย อังกฤษ ตัวเลข เว้นวรรค และ _ - .' }; if (n < NAME_MIN) return { error: `ชื่อต้องยาวอย่างน้อย ${NAME_MIN} ตัวอักษร` }; if (n > NAME_MAX) return { error: `ชื่อยาวได้ไม่เกิน ${NAME_MAX} ตัวอักษร` };
  if (MARKS.test(name)) return { error: 'วางสระหรือวรรณยุกต์ไม่ถูกต้อง' }; const key = nameKey(name); if ([...key].length < 3) return { error: 'ใช้ตัวอักษรมากกว่านี้อีกหน่อย' }; if (RESERVED.has(name.toLowerCase()) || [...RESERVED].some((r) => nameKey(r) === key)) return { error: 'ชื่อนี้สงวนไว้ ใช้ชื่ออื่น' }; return { name, key };
}
