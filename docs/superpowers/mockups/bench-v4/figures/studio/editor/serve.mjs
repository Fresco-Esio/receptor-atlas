/* Handle editor server: serves bench-v4/figures/ and saves the edited figure.
   node serve.mjs [port]  ->  http://localhost:4190/studio/editor/
   POST /save writes studio/editor/figure.json and keeps a timestamped copy in studio/editor/history/. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const PORT = +(process.argv[2] || process.env.PORT || 4190);
const TYPES = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.css': 'text/css' };

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'POST' && url.pathname === '/save') {
    let body = '';
    req.on('data', c => { body += c; if (body.length > 20e6) req.destroy(); });
    req.on('end', () => {
      try {
        const fig = JSON.parse(body);
        if (!Array.isArray(fig.shapes)) throw new Error('no shapes');
        const text = JSON.stringify(fig);
        fs.writeFileSync(path.join(HERE, 'figure.json'), text);
        fs.mkdirSync(path.join(HERE, 'history'), { recursive: true });
        fs.writeFileSync(path.join(HERE, 'history', `figure-${new Date().toISOString().replace(/[:.]/g, '-')}.json`), text);
        res.writeHead(200, { 'content-type': 'application/json' }).end('{"ok":true}');
      } catch (e) { res.writeHead(400).end(String(e.message)); }
    });
    return;
  }
  if (url.pathname === '/') { res.writeHead(302, { location: '/studio/editor/' }).end(); return; }
  let p = path.normalize(path.join(ROOT, decodeURIComponent(url.pathname)));
  if (!p.startsWith(ROOT)) { res.writeHead(403).end(); return; }
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  if (!fs.existsSync(p)) { res.writeHead(404).end('not found'); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(p).pipe(res);
}).listen(PORT, () => console.log(`brain editor on http://localhost:${PORT}/studio/editor/`));
