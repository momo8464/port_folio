// Serveur de test local (sans Cloudflare) : node dev-server.mjs
// Simule Cloudflare Pages Functions + D1 avec SQLite intégré à Node 22+.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8788);
const db = new DatabaseSync(path.join(root, '.local-db.sqlite'));
db.exec(await readFile(path.join(root, 'schema.sql'), 'utf8'));

// Mini-émulation de l'API D1
const D1 = {
  prepare(sql) {
    let args = [];
    const stmt = {
      bind(...a) { args = a; return stmt; },
      async first() { return db.prepare(sql).get(...args) ?? null; },
      async all() { return { results: db.prepare(sql).all(...args) }; },
      async run() { db.prepare(sql).run(...args); return { success: true }; }
    };
    return stmt;
  }
};

const vars = {};
try {
  for (const line of (await readFile(path.join(root, '.dev.vars'), 'utf8')).split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m) vars[m[1]] = m[2];
  }
} catch {}
const env = { DB: D1, ...vars };

// En-têtes de sécurité du fichier public/_headers (bloc /*), comme sur Cloudflare
const securityHeaders = {};
try {
  const block = (await readFile(path.join(root, 'public/_headers'), 'utf8')).split(/\r?\n\r?\n/)[0];
  for (const line of block.split(/\r?\n/).slice(1)) {
    const m = line.match(/^\s+([^:]+):\s*(.+)$/);
    if (m) securityHeaders[m[1]] = m[2];
  }
} catch {}

const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.pdf': 'application/pdf' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (url.pathname.startsWith('/api/') || url.pathname === '/cv') {
      const file = url.pathname === '/cv' ? 'functions/cv.js' : 'functions/api/' + url.pathname.slice(5).replace(/[^a-z]/g, '') + '.js';
      const mod = await import(pathToFileURL(path.join(root, file)).href);
      const method = req.method[0] + req.method.slice(1).toLowerCase();
      const fn = mod['onRequest' + method];
      const chunks = []; for await (const c of req) chunks.push(c);
      const request = new Request(url, { method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined });
      const response = fn ? await fn({ request, env }) : new Response('Méthode non autorisée', { status: 405 });
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
      return;
    }
    let file = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname;
    if (!path.extname(file)) file += '/index.html';
    const full = path.join(root, 'public', path.normalize(file));
    if (!full.startsWith(path.join(root, 'public'))) throw new Error();
    const body = await readFile(full);
    res.writeHead(200, { ...securityHeaders, 'Content-Type': types[path.extname(full)] || 'application/octet-stream' });
    res.end(body);
  } catch (e) {
    if (e?.code !== 'ENOENT') console.error(e);
    res.writeHead(404); res.end('Introuvable');
  }
}).listen(PORT, () => console.log(`Portfolio en local : http://localhost:${PORT}  (gestion : /gestion)`));
