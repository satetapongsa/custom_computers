import { readFileSync } from 'node:fs';
import { defineConfig, loadEnv } from 'vite';
/* ตอนพัฒนา: มี DATABASE_URL ใช้ Neon จริง ถ้าไม่มีใช้ฐานข้อมูลจำลองในหน่วยความจำ */
const api = () => ({
  name: 'board-api', apply: 'serve',
  configureServer(server) {
    let app; const boot = async () => {
      const env = loadEnv('development', process.cwd(), ''); if (env.DATABASE_URL) { process.env.DATABASE_URL = env.DATABASE_URL; if (env.APP_SECRET) process.env.APP_SECRET = env.APP_SECRET; return (await server.ssrLoadModule('/server/app.js')).handle; }
      const { PGlite } = await import('@electric-sql/pglite'), db = new PGlite(); await db.exec(readFileSync('db/schema.sql', 'utf8')); const { createApp } = await server.ssrLoadModule('/server/handlers.js'); return createApp({ db: async (t, p) => (await db.query(t, p)).rows, secret: 'local-dev-only' });
    };
    server.middlewares.use(async (req, res, next) => {
      if (!req.url.startsWith('/api/')) return next(); try { app ||= boot(); const h = new Headers(); for (const k in req.headers) h.set(k, String(req.headers[k])); const has = !['GET', 'HEAD'].includes(req.method), r = await (await app)(new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers: h, ...(has ? { body: req, duplex: 'half' } : {}) })); res.statusCode = r.status; r.headers.forEach((v, k) => res.setHeader(k, v)); res.end(Buffer.from(await r.arrayBuffer())); } catch (e) { app = null; next(e); }
    });
  },
});
export default defineConfig({ base: './', plugins: [api()], server: { port: 5183, strictPort: true }, build: { target: 'es2022', chunkSizeWarningLimit: 1200 } });
