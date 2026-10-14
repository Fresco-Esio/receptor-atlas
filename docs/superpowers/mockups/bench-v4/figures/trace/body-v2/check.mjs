// Overlay check: draws the figure's shapes (check.json, plate px of the figure) onto each source plate.
// node check.mjs            -> check-1212.html, check-1224.html, check-1218.html (open with tools/shoot.mjs)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url)) + path.sep;
const C = JSON.parse(fs.readFileSync(DIR + 'check.json', 'utf8'));
const MID = 105.5;
const SRC = '../../source-grays/';
const line = (pts, closed) => 'M' + pts.map(p => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join(' L') + (closed ? ' Z' : '');

/* the figure's plate maps: silhouette px -> source plate px (inverse of each build transform) */
const MAPS = {
  1212: { w: 218, h: 400, map: p => p },
  1224: { w: 553, h: 650, map: ([x, y]) => [285 + (x - MID) / 0.23, 358.5 + (y - 255) / 0.23] },
  1218: { w: 409, h: 500, map: ([x, y]) => [205 + (x - (MID + 6)) / 0.25, 116 + (y - 120) / 0.25] }
};

function page(name, src, w, h, layers, scale) {
  const els = layers.map(L => `<path d="${line(L.pts.map(MAPS[name].map), L.closed)}" fill="none" stroke="${L.stroke}" stroke-width="0.5" vector-effect="non-scaling-stroke"/>`).join('');
  const dots = Object.entries(C.anchors).map(([k, p]) => {
    const q = MAPS[name].map(p);
    return `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="1.1" fill="#fff"/><text x="${(q[0] + 1.5).toFixed(1)}" y="${(q[1] - 1).toFixed(1)}" font-size="4" fill="#fff">${k}</text>`;
  }).join('');
  const html = `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#000}svg{display:block}</style>
<svg xmlns="http://www.w3.org/2000/svg" width="${w * scale}" height="${h * scale}" viewBox="0 0 ${w} ${h}">
<image href="${SRC}${src}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none"/>${els}${dots}</svg>`;
  fs.writeFileSync(DIR + `check-${name}.html`, html);
  return DIR + `check-${name}.html`;
}

page(1212, 'Gray1212.png', 218, 400, [
  { pts: C.body, closed: true, stroke: '#f0f' }, { pts: C.head, closed: true, stroke: '#0ff' }
], 3);
page(1224, 'Gray1224upright.png', 553, 650, [
  { pts: C.liver, closed: true, stroke: '#0f0' }, { pts: C.stomach, closed: true, stroke: '#08f' }, { pts: C.colon, closed: false, stroke: '#ff0' }
], 2);
page(1218, 'Gray1218.png', 409, 500, [{ pts: C.heart, closed: true, stroke: '#f80' }], 2);
console.log('wrote check-1212.html, check-1224.html, check-1218.html');
