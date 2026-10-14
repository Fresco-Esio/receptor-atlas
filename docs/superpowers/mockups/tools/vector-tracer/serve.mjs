/* Vector tracer server: serves this folder and keeps projects in ./projects/.
   node serve.mjs [port]     (default 4191; http://localhost:4191/)
   GET  /api/projects              list saved projects
   GET  /api/project?name=x        one project's JSON
   POST /api/save?name=x           write projects/x.json and a timestamped copy in projects/history/x/
   Everything else is a static file from this folder. No dependencies. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECTS = path.join(HERE, 'projects');
const PORT = +(process.argv[2] || process.env.PORT || 4191);
const TYPES = { '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.css': 'text/css', '.jpg': 'image/jpeg' };

/* project names: letters, digits, space, dot, dash, underscore; no path separators */
const safeName = raw => (String(raw || '').replace(/[^\w .-]/g, '-').replace(/^[. -]+/, '').trim().slice(0, 80)) || 'untitled';
const json = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(obj)); };

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;

  if (p === '/api/projects' && req.method === 'GET') {
    fs.mkdirSync(PROJECTS, { recursive: true });
    const list = fs.readdirSync(PROJECTS).filter(f => f.endsWith('.json'))
      .map(f => ({ name: f.slice(0, -5), mtime: fs.statSync(path.join(PROJECTS, f)).mtimeMs }))
      .sort((a, b) => b.mtime - a.mtime);
    return json(res, 200, list);
  }
  if (p === '/api/project' && req.method === 'GET') {
    const file = path.join(PROJECTS, safeName(url.searchParams.get('name')) + '.json');
    if (!fs.existsSync(file)) return json(res, 404, { error: 'no such project' });
    res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    return fs.createReadStream(file).pipe(res);
  }
  if (p === '/api/save' && req.method === 'POST') {
    const name = safeName(url.searchParams.get('name'));
    let body = '';
    req.on('data', c => { body += c; if (body.length > 60e6) req.destroy(); });
    req.on('end', () => {
      try {
        const doc = JSON.parse(body);
        if (!Array.isArray(doc.layers)) throw new Error('not a vector-tracer document');
        const text = JSON.stringify(doc);
        fs.mkdirSync(path.join(PROJECTS, 'history', name), { recursive: true });
        fs.writeFileSync(path.join(PROJECTS, name + '.json'), text);
        const stamp = new Date().toISOString().replace(/[:.]/g, '-');
        const hist = path.join('history', name, stamp + '.json');
        fs.writeFileSync(path.join(PROJECTS, hist), text);
        json(res, 200, { ok: true, file: 'projects/' + name + '.json', history: 'projects/' + hist.split(path.sep).join('/') });
      } catch (e) { json(res, 400, { ok: false, error: String(e.message) }); }
    });
    return;
  }

  if (p.startsWith('/api/')) return json(res, 404, { error: 'unknown API route' });
  let file = path.normalize(path.join(HERE, decodeURIComponent(p)));
  if (!file.startsWith(HERE)) { res.writeHead(403).end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) { res.writeHead(404).end('not found'); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, () => console.log(`vector tracer on http://localhost:${PORT}/`));
