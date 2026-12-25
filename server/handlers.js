import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { sanitize } from '../src/state.js';
import { score, card } from '../src/score.js';
import { checkName, nameKey } from '../src/net/names.js';
import { passes } from '../src/net/pow.js';

const MODES = ['pc', 'lap', 'mac'], SORT = { like: 'b.likes desc, b.score desc, b.id', score: 'b.score desc, b.likes desc, b.id', new: 'b.updated_at desc, b.id' }, PAGE = 20, BITS = 17, MAX_BODY = 16384, YEAR = 31536000;
class Fail extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const sha = (t) => createHash('sha256').update(t).digest('hex'), same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });

/* ชุดที่เผยแพร่: เก็บเฉพาะค่าที่รู้จัก ตัดรูปส่วนตัวและค่าการแสดงผลของเครื่องผู้ใช้ออก */
export function publicBuild(raw, mode) {
  const s = sanitize({ ...(raw && typeof raw === 'object' ? raw : {}), mode }); if (s.scene.id === 'photo') s.scene.id = 'studio'; if (s.setup.screen === 'image') s.setup.screen = 'valley'; if (s.cooler.lcd === 'image') s.cooler.lcd = 'temp'; delete s.view; return s;
}

/* db(text, params) คืนแถว, secret ใช้เซ็นคุกกี้และโจทย์, bits ปรับความยากได้ในชุดทดสอบ */
export function createApp({ db, secret, bits = BITS, now = Date.now }) {
  const sign = (kind, t) => createHmac('sha256', secret).update(`${kind}|${t}`).digest('base64url');
  const ipOf = (q) => q.headers.get('x-real-ip') || q.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
  /* นับจำนวนครั้งในฐานข้อมูล เพราะแต่ละอินสแตนซ์ไม่ได้ใช้หน่วยความจำร่วมกัน เก็บเฉพาะค่าแฮชของไอพี */
  async function limit(q, name, max, secs, who = ipOf(q)) {
    const k = `${name}:${sign('rate', who).slice(0, 24)}`, [r] = await db(`insert into rate (k, n, exp) values ($1, 1, now() + $2::int * interval '1 second') on conflict (k) do update set n = case when rate.exp < now() then 1 else rate.n + 1 end, exp = case when rate.exp < now() then excluded.exp else rate.exp end returning n`, [k, secs]);
    if (Math.random() < 0.02) { await db('delete from rate where exp < now()', []); await db('delete from used where exp < now()', []); } if (r.n > max) throw new Fail(429, 'ทำรายการถี่เกินไป รอสักครู่แล้วลองใหม่');
  }
  /* กันเว็บอื่นสั่งงานแทนผู้ใช้: ต้องมาจากโดเมนเดียวกันและเป็น JSON เท่านั้น */
  function guard(q) {
    const o = q.headers.get('origin'), host = q.headers.get('x-forwarded-host') || q.headers.get('host') || new URL(q.url).host; let ok = false; try { ok = !!o && new URL(o).host === host; } catch { /* ต้นทางผิดรูป */ }
    const site = q.headers.get('sec-fetch-site'); if (!ok || (site && site !== 'same-origin')) throw new Fail(403, 'คำขอไม่ได้มาจากหน้าเว็บนี้'); if (!(q.headers.get('content-type') || '').startsWith('application/json')) throw new Fail(415, 'รูปแบบข้อมูลไม่ถูกต้อง');
  }
  async function body(q) {
    if (+(q.headers.get('content-length') || 0) > MAX_BODY) throw new Fail(413, 'ข้อมูลใหญ่เกินไป'); const parts = []; let n = 0; if (q.body) for await (const c of q.body) { n += c.length; if (n > MAX_BODY) throw new Fail(413, 'ข้อมูลใหญ่เกินไป'); parts.push(c); }
    try { const d = JSON.parse(Buffer.concat(parts).toString('utf8')); if (d && typeof d === 'object' && !Array.isArray(d)) return d; } catch { /* ไม่ใช่ JSON */ } throw new Fail(400, 'รูปแบบข้อมูลไม่ถูกต้อง');
  }
  /* ตัวตน: คุกกี้สุ่มที่เซ็นแล้ว สคริปต์ในหน้าเว็บอ่านไม่ได้ ฐานข้อมูลเก็บแค่ค่าแฮช */
  const cookieOf = (q) => { const m = (q.headers.get('cookie') || '').match(/(?:^|;\s*)pcid=([\w-]{43})\.([\w-]{43})(?:;|$)/); return m && same(m[2], sign('id', m[1])) ? sha(m[1]) : null; };
  const mint = () => { const t = randomBytes(32).toString('base64url'); return { who: sha(t), cookie: `pcid=${t}.${sign('id', t)}` }; };
  const setCookie = (q, c) => { const local = /^(localhost|127\.0\.0\.1)(:|$)/.test(q.headers.get('host') || new URL(q.url).host); return { 'set-cookie': `${c}; Path=/api; Max-Age=${YEAR}; HttpOnly; SameSite=Strict${local ? '' : '; Secure'}` }; };
  async function proof(p) {
    const c = typeof p?.c === 'string' ? p.c : '', m = c.match(/^(\d{13})\.(\d{1,2})\.([\w-]{22})\.([\w-]{43})$/); if (!m || !same(m[4], sign('pow', `${m[1]}.${m[2]}.${m[3]}`)) || !Number.isSafeInteger(p.n) || p.n < 0) throw new Fail(400, 'ยืนยันไม่ผ่าน ลองใหม่อีกครั้ง'); if (+m[1] < now()) throw new Fail(400, 'หมดเวลา ลองใหม่อีกครั้ง'); if (!passes(c, p.n, +m[2])) throw new Fail(400, 'ยืนยันไม่ผ่าน ลองใหม่อีกครั้ง');
    const [r] = await db(`insert into used (nonce, exp) values ($1, now() + interval '15 minutes') on conflict do nothing returning nonce`, [m[3]]); if (!r) throw new Fail(400, 'ยืนยันซ้ำ ลองใหม่อีกครั้ง');
  }
  const dup = (e) => { if (e?.code === '23505') throw new Fail(409, 'ชื่อนี้มีคนใช้แล้ว ลองชื่ออื่น'); throw e; };
  const owner = async (q) => { const who = cookieOf(q); return who ? (await db('select id, name from profiles where token_hash = $1', [who]))[0] : null; };

  const routes = {
    'GET challenge': async (q) => { await limit(q, 'chal', 60, 600); const t = `${now() + 600000}.${bits}.${randomBytes(16).toString('base64url')}`; return json({ c: `${t}.${sign('pow', t)}`, bits }); },
    'GET board': async (q, u) => {
      await limit(q, 'read', 240, 60); const mode = MODES.includes(u.get('mode')) ? u.get('mode') : 'all', by = Object.hasOwn(SORT, u.get('sort')) ? u.get('sort') : 'like', page = Math.min(50, Math.max(0, parseInt(u.get('page'), 10) || 0)), find = nameKey((u.get('q') || '').normalize('NFC').slice(0, 30)).replace(/[\\%_]/g, '\\$&');
      const rows = await db(`select p.name, b.mode, b.build, b.score, b.likes, b.updated_at from builds b join profiles p on p.id = b.profile_id where ($1 = 'all' or b.mode = $1) and ($2 = '' or p.name_key like $2 || '%') order by ${SORT[by]} limit ${PAGE + 1} offset $3`, [mode, find, page * PAGE]);
      return json({ items: rows.slice(0, PAGE).map((r) => ({ name: r.name, mode: r.mode, score: r.score, likes: r.likes, at: new Date(r.updated_at).getTime(), ...card(sanitize(r.build)) })), more: rows.length > PAGE });
    },
    'GET profile': async (q, u) => {
      await limit(q, 'read', 240, 60); const c = checkName(u.get('name') || ''); if (c.error) throw new Fail(404, 'ไม่พบโปรไฟล์นี้'); const who = cookieOf(q);
      const rows = await db(`select p.name, p.created_at, (p.token_hash = $2) as mine, b.mode, b.build, b.score, b.likes, exists (select 1 from likes l where l.build_id = b.id and l.voter = $2) as liked from profiles p left join builds b on b.profile_id = p.id where p.name_key = $1 order by b.updated_at desc`, [c.key, who || '']); if (!rows.length) throw new Fail(404, 'ไม่พบโปรไฟล์นี้');
      return json({ name: rows[0].name, at: new Date(rows[0].created_at).getTime(), mine: !!rows[0].mine, builds: rows.filter((r) => r.mode).map((r) => ({ mode: r.mode, build: publicBuild(r.build, r.mode), score: r.score, likes: r.likes, liked: !!r.liked })) });
    },
    'POST profile': async (q) => {
      guard(q); await limit(q, 'pub', 40, 3600); const d = await body(q); if (d.hp) throw new Fail(400, 'รูปแบบข้อมูลไม่ถูกต้อง'); const c = checkName(d.name); if (c.error) throw new Fail(422, c.error); if (!MODES.includes(d.mode)) throw new Fail(422, 'เลือกโหมดเครื่องก่อน');
      const b = publicBuild(d.build, d.mode); const me = await owner(q);
      if (!me) {
        await proof(d.pow); if ((await db('select 1 from profiles where name_key = $1', [c.key])).length) throw new Fail(409, 'ชื่อนี้มีคนใช้แล้ว ลองชื่ออื่น'); await limit(q, 'join', 6, 86400); const id = mint(), code = randomBytes(15).toString('hex').toUpperCase().match(/.{5}/g).join('-');
        /* สร้างชื่อและชุดในคำสั่งเดียว พลาดอย่างใดอย่างหนึ่งจะไม่เหลือชื่อค้าง */
        await db('with p as (insert into profiles (name, name_key, token_hash, recovery_hash) values ($1, $2, $3, $4) returning id) insert into builds (profile_id, mode, build, score) select id, $5, $6::jsonb, $7::int from p', [c.name, c.key, id.who, sha(code), d.mode, JSON.stringify(b), score(b)]).catch(dup); return json({ name: c.name, code }, 200, setCookie(q, id.cookie));
      }
      if (me.name !== c.name) await db('update profiles set name = $2, name_key = $3 where id = $1', [me.id, c.name, c.key]).catch(dup);
      await db('insert into builds (profile_id, mode, build, score) values ($1, $2, $3::jsonb, $4) on conflict (profile_id, mode) do update set build = excluded.build, score = excluded.score, updated_at = now()', [me.id, d.mode, JSON.stringify(b), score(b)]); return json({ name: c.name });
    },
    /* ลบถาวรทั้งโปรไฟล์ หรือเฉพาะโหมดเดียว */
    'DELETE profile': async (q) => { guard(q); await limit(q, 'pub', 40, 3600); const d = await body(q), me = await owner(q); if (!me) throw new Fail(401, 'ไม่พบโปรไฟล์ของเครื่องนี้'); if (d.mode !== undefined) { if (!MODES.includes(d.mode)) throw new Fail(422, 'เลือกโหมดเครื่องก่อน'); await db('delete from builds where profile_id = $1 and mode = $2', [me.id, d.mode]); } else await db('delete from profiles where id = $1', [me.id]); return json({ ok: true }); },
    'GET me': async (q) => { await limit(q, 'read', 240, 60); const me = await owner(q); if (!me) return json({ name: null, modes: [] }); return json({ name: me.name, modes: (await db('select mode from builds where profile_id = $1', [me.id])).map((r) => r.mode) }); },
    /* กู้โปรไฟล์ด้วยรหัส แล้วเปลี่ยนคุกกี้ใหม่ ของเดิมใช้ไม่ได้ทันที */
    'POST me': async (q) => { guard(q); await limit(q, 'recover', 8, 3600); const d = await body(q); await proof(d.pow); const code = typeof d.code === 'string' ? d.code.toUpperCase().replace(/[^0-9A-F]/g, '').match(/.{1,5}/g)?.join('-') || '' : '', id = mint(), [r] = await db('update profiles set token_hash = $2 where recovery_hash = $1 returning name', [sha(code), id.who]); if (!r) throw new Fail(404, 'รหัสกู้คืนไม่ถูกต้อง'); return json({ name: r.name }, 200, setCookie(q, id.cookie)); },
    'POST like': async (q) => {
      guard(q); await limit(q, 'like', 120, 3600); const d = await body(q), c = checkName(d.name); if (c.error || !MODES.includes(d.mode)) throw new Fail(404, 'ไม่พบชุดนี้'); let who = cookieOf(q), head = {}; if (!who) { if (!d.pow) throw new Fail(428, 'ต้องยืนยันก่อน'); await proof(d.pow); await limit(q, 'voter', 15, 86400); const id = mint(); who = id.who; head = setCookie(q, id.cookie); }
      const [b] = await db('select b.id, p.token_hash from builds b join profiles p on p.id = b.profile_id where p.name_key = $1 and b.mode = $2', [c.key, d.mode]); if (!b) throw new Fail(404, 'ไม่พบชุดนี้'); if (b.token_hash === who) throw new Fail(403, 'กดถูกใจชุดของตัวเองไม่ได้');
      const [r] = await db(d.on === false ? 'with t as (delete from likes where build_id = $1 and voter = $2 returning 1) update builds set likes = greatest(0, likes - (select count(*)::int from t)) where id = $1 returning likes' : 'with t as (insert into likes (build_id, voter) values ($1, $2) on conflict do nothing returning 1) update builds set likes = likes + (select count(*)::int from t) where id = $1 returning likes', [b.id, who]); return json({ likes: r.likes, liked: d.on !== false }, 200, head);
    },
  };
  return async function handle(q) {
    const u = new URL(q.url), path = u.pathname.replace(/^\/api\//, '').replace(/\/$/, ''), run = Object.hasOwn(routes, `${q.method} ${path}`) && routes[`${q.method} ${path}`];
    try { if (!run) { const any = Object.keys(routes).filter((k) => k.endsWith(` ${path}`)); return any.length ? json({ error: 'ไม่รองรับคำสั่งนี้' }, 405, { allow: any.map((k) => k.split(' ')[0]).join(', ') }) : json({ error: 'ไม่พบหน้านี้' }, 404); } if (!db) throw new Fail(503, 'ยังไม่ได้เชื่อมฐานข้อมูล'); return await run(q, u.searchParams); }
    catch (e) { if (e instanceof Fail) return json({ error: e.message }, e.status, e.status === 429 ? { 'retry-after': '60' } : {}); console.error('api', path, e?.code || e?.name || 'error'); return json({ error: e?.code === '42P01' ? 'ยังไม่ได้สร้างตารางในฐานข้อมูล' : 'ระบบขัดข้อง ลองใหม่อีกครั้ง' }, e?.code === '42P01' ? 503 : 500); }
  };
}
