import { solve } from './pow.js';
/* เรียกเซิร์ฟเวอร์ของเว็บเดียวกันเท่านั้น ข้อผิดพลาดเป็นข้อความไทยที่แสดงได้เลย */
async function call(method, path, data) {
  let r, d; try { r = await fetch(`/api/${path}`, { method, credentials: 'same-origin', ...(data ? { headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) } : {}) }); } catch { throw new Error('เชื่อมต่อไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่'); }
  try { d = await r.json(); } catch { throw Object.assign(new Error('ระบบกระดานอันดับยังไม่พร้อม'), { status: r.status }); } if (!r.ok) throw Object.assign(new Error(typeof d.error === 'string' ? d.error : 'ระบบขัดข้อง ลองใหม่อีกครั้ง'), { status: r.status }); return d;
}
const proof = async () => { const { c, bits } = await call('GET', 'challenge'); return { c, n: await solve(c, Math.min(22, bits)) }; };
export const board = (mode, sort, q, page) => call('GET', `board?${new URLSearchParams({ mode, sort, q, page })}`);
export const profile = (name) => call('GET', `profile?${new URLSearchParams({ name })}`);
export const me = () => call('GET', 'me');
export const publish = async (name, mode, build, hp, known) => call('POST', 'profile', { name, mode, build, hp, ...(known ? {} : { pow: await proof() }) });
export const remove = (mode) => call('DELETE', 'profile', mode ? { mode } : {});
export const recover = async (code) => call('POST', 'me', { code, pow: await proof() });
export async function like(name, mode, on) { try { return await call('POST', 'like', { name, mode, on }); } catch (e) { if (e.status !== 428) throw e; return call('POST', 'like', { name, mode, on, pow: await proof() }); } }
