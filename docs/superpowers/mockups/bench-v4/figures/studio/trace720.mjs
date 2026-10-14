/* Run tools/trace.html on Gray 720 with shapes given in FIGURE units (the editor's coordinates) and
   return results in figure units. The plate sits where the editor's underlay puts it.
   import { trace720, toPlate, toFig } from './trace720.mjs' */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MOCK = path.resolve(HERE, '../../..');
const fig = JSON.parse(fs.readFileSync(path.join(HERE, 'editor/figure.json'), 'utf8'));
const U = fig.underlay, KX = U.w / 600, KY = U.h / 526;
export const toPlate = ([x, y]) => [(x - U.x) / KX, (y - U.y) / KY];
export const toFig = ([x, y]) => [U.x + x * KX, U.y + y * KY];

/* shapes: trace.html shape configs whose point fields (points, poly, seed) are in figure units */
export function trace720(shapes, { shot = 'trace720' } = {}) {
  const conv = shapes.map(s => ({ ...s, ...(s.points && { points: s.points.map(toPlate) }), ...(s.poly && { poly: s.poly.map(toPlate) }), ...(s.seed && { seed: toPlate(s.seed) }) }));
  const cfg = { src: '../bench-v4/figures/source-grays/Gray720.png', scale: 3, shapes: conv };
  fs.writeFileSync(path.join(MOCK, 'tools/.trace-cfg.json'), JSON.stringify(cfg, (k, v) => typeof v === 'number' ? Math.round(v * 100) / 100 : v));
  const url = pathToFileURL(path.join(MOCK, 'tools/trace.html')).href + '#file=.trace-cfg.json';
  const raw = execFileSync('node', ['tools/shoot.mjs', url, '--sizes', '1800x1578', '--wait', '800', '--steps', 'bench-v4/figures/trace/read.json', '--out', 'bench-v4/figures/studio/out', '--prefix', shot], { cwd: MOCK, maxBuffer: 256e6 }).toString();
  const res = Object.entries(JSON.parse(raw).audits).find(([k]) => k.endsWith(':read'))[1];
  if (res.error) throw new Error(res.error);
  const paths = {}, nodes = {};
  /* paths come back as absolute M/C/L/Z in plate px: map every x,y pair */
  for (const [id, d] of Object.entries(res.paths)) { let i = 0, x = 0; paths[id] = d.replace(/-?\d*\.?\d+(?:e-?\d+)?/g, n => { if (i++ % 2 === 0) { x = +n; return '\u0000'; } const q = toFig([x, +n]); return q[0].toFixed(2) + ' ' + q[1].toFixed(2); }).replace(/\u0000 /g, ''); }
  for (const [id, P] of Object.entries(res.nodes || {})) nodes[id] = P.map(toFig);
  const strokes = {}; for (const [id, q] of Object.entries(res.strokes || {})) strokes[id] = { ...q, pts: q.pts.map(([x, y, w]) => [...toFig([x, y]), w * KX]) };
  return { paths, nodes, strokes, stats: res.stats };
}
