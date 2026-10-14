// Apply a registration (T from icp*.json) to every Gray 727 path and write an overlay JSON for view.py
// usage: node apply.mjs T.json out-overlay.json
import fs from 'node:fs';
import { load727, flatten } from './parse727.mjs';
const [, , tFile, outFile] = process.argv;
const { T, MIRROR } = JSON.parse(fs.readFileSync(tFile, 'utf8'));
const ap = ([x, y]) => [T.a * x + T.c * y + T.e, T.b * x + T.d * y + T.f];
const P = load727();
const lines = P.map(p => {
  const pts = p.subs.flatMap(s => flatten(s, 1.5)).map(([x, y]) => ap([MIRROR - x, y]));
  const c = p.id === 'path9' ? '#e33' : p.filled ? (p.fill === '#c4c4c4' ? '#999' : '#d80') : '#3af';
  return { pts, c, w: p.id === 'path9' ? 2 : 1, closed: p.filled && p.id !== 'path95' };
});
fs.writeFileSync(outFile, JSON.stringify({ lines }));
console.log('wrote', outFile, lines.length);
