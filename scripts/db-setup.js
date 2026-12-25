import { readFileSync } from 'node:fs';
import { neon } from '@neondatabase/serverless';
const url = process.env.DATABASE_URL; if (!url) { console.error('Set DATABASE_URL in .env first (see .env.example)'); process.exit(1); }
const sql = neon(url), text = readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8').replace(/^--.*$/gm, '');
try { for (const q of text.split(';').map((x) => x.trim()).filter(Boolean)) await sql.query(q, []); console.log('Database is ready'); } catch (e) { console.error('Setup failed:', e.code || e.name, '- check DATABASE_URL and try again'); process.exit(1); }
