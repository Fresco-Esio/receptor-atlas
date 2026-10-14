import fs from 'node:fs';
import { read727, mapPath, OUT } from './lib.mjs';
const M = [-1, 0, 0, 1, 1026, 0];
const body = read727().map(p => { const d = mapPath(p.d, M); return p.filled ? `<path d="${d}" fill="#222"/>` : `<path d="${d}" fill="${p.grey ? '#ccc' : 'none'}" stroke="#222" stroke-width="1.2"/>`; }).join('');
let g = ''; for (let x = 0; x <= 1030; x += 20) g += `<line x1="${x}" y1="0" x2="${x}" y2="800" stroke="${x % 100 ? '#9c9' : '#e33'}" stroke-width="${x % 100 ? .4 : .9}"/>` + (x % 100 ? '' : `<text x="${x + 2}" y="12" font-size="11" fill="#e33">${x}</text>`);
for (let y = 0; y <= 800; y += 20) g += `<line x1="0" y1="${y}" x2="1030" y2="${y}" stroke="${y % 100 ? '#9c9' : '#e33'}" stroke-width="${y % 100 ? .4 : .9}"/>` + (y % 100 ? '' : `<text x="2" y="${y - 2}" font-size="11" fill="#e33">${y}</text>`);
fs.writeFileSync(new URL('grid727.html', OUT), `<!doctype html><body style="margin:0;background:#fff"><svg width="1545" height="1200" viewBox="0 0 1030 800">${g}${body}</svg></body>`);
