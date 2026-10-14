/* Step 8: gestalt shapes. Snapped Gray 720 traces, simplified with a large fitting tolerance so lobulation
   drops out; cerebellum fitted into the space under 727's tentorial border. */
import fs from 'node:fs';
import { read727, mapPath, fitPath, OUT } from './lib.mjs';
const paths = read727(), MIRROR = [-1, 0, 0, 1, 1026, 0];
const N = JSON.parse(fs.readFileSync(new URL('snap1-nodes.json', OUT), 'utf8'));
const k = 1.71, top720 = [305, 272], CUT = [528, 392];
const stem720 = N.stem.map(([x, y]) => y > 425 ? [x + (y - 425) * 0.15, y + (y - 425) * 1.1] : [x, y]);
const stem = stem720.map(([x, y]) => [CUT[0] + (x - top720[0]) * k, CUT[1] + (y - top720[1]) * k]);
const stemBack = Math.max(...stem.filter(p => p[1] < 560).map(p => p[0]));
const bx = N.cereb.map(p => p[0]), by = N.cereb.map(p => p[1]);
const [x0, x1, y0, y1] = [Math.min(...bx), Math.max(...bx), Math.min(...by), Math.max(...by)];
const L = stemBack + 8, R = 935, T = 496, B = 772;
const cb = N.cereb.map(([x, y]) => [L + (x - x0) / (x1 - x0) * (R - L), T + (y - y0) / (y1 - y0) * (B - T)]);
const d = pts => 'M' + pts.map(p => p.map(v => v.toFixed(2)).join(' ')).join(' L') + 'Z';
const INK = 'oklch(90% 0.02 80)', GROUND = 'oklch(26% 0.065 25)';
const S = (w, op = 1) => `stroke="${INK}" stroke-width="${w}" stroke-opacity="${op}" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"`;
const cortex = paths.map(p => {
  const dd = mapPath(p.d, MIRROR);
  if (p.outline) return `<path d="${fitPath(dd, { sigma: 0.8, error: 0.6, corner: 70 }).d}" fill="${GROUND}" ${S(1.5)}/>`;
  if (p.grey) return '';
  if (p.filled) return `<path d="${fitPath(dd, { sigma: 0.6, error: 0.5, corner: 40 }).d}" fill="${INK}" fill-opacity=".92"/>`;
  return `<path d="${fitPath(dd, { sigma: 0.8, error: 0.6, corner: 70 }).d}" fill="none" ${S(1, .8)}/>`;
}).join('\n');
const cbFit = fitPath(d(cb), { sigma: 10, error: 4, corner: 120 });
const stemFit = fitPath(d(stem), { sigma: 6, error: 2.5, corner: 75 });
console.log('cerebellum segments', cbFit.segments, 'stem segments', stemFit.segments);
const fig = `<svg width="900" height="760" viewBox="0 0 1030 870">${cortex}
<path d="${cbFit.d}" fill="${GROUND}" ${S(1.5)}/>
<path d="${stemFit.d}" fill="${GROUND}" ${S(1.5)}/></svg>`;
fs.writeFileSync(new URL('step8.html', OUT), `<!doctype html><body style="margin:0;background:${GROUND}"><div style="position:absolute;left:30px;top:20px">${fig}</div></body>`);
fs.writeFileSync(new URL('step8-shapes.json', OUT), JSON.stringify({ stem: stemFit.d, cereb: cbFit.d }));
