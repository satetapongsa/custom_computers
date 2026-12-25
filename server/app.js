import { createHash } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import { createApp } from './handlers.js';
/* เชื่อม Neon ผ่าน HTTP ใช้ DATABASE_URL ตัวเดียว ส่วน APP_SECRET ไม่ใส่ก็ได้ */
const url = process.env.DATABASE_URL, sql = url ? neon(url) : null;
export const handle = createApp({ db: sql && ((text, params) => sql.query(text, params)), secret: process.env.APP_SECRET || createHash('sha256').update(`pc-board|${url || ''}`).digest('hex') });
