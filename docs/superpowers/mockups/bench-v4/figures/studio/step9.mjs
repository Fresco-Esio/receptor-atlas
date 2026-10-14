/* Step 8: gestalt shapes. Snapped Gray 720 traces, simplified with a large fitting tolerance so lobulation
   drops out; cerebellum fitted into the space under 727's tentorial border. */
import fs from 'node:fs';
import { read727, mapPath, fitPath, taper, OUT } from './lib.mjs';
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
const CB = ([x, y]) => [L + (x - x0) / (x1 - x0) * (R - L), T + (y - y0) / (y1 - y0) * (B - T)];
const ST = ([x, y]) => { const [a, b] = y > 425 ? [x + (y - 425) * 0.15, y + (y - 425) * 1.1] : [x, y]; return [CUT[0] + (a - top720[0]) * k, CUT[1] + (b - top720[1]) * k]; };
const arbor = [
  { p: [[366,357],[390,352],[415,352],[440,357]], w0: 9, w1: 4 },
  { p: [[385,353],[388,330],[393,305]], w0: 5, w1: 0 },
  { p: [[412,352],[430,330],[452,310]], w0: 5, w1: 0 },
  { p: [[440,357],[465,352],[490,350]], w0: 4.5, w1: 0 },
  { p: [[432,360],[455,380],[476,403]], w0: 4.5, w1: 0 },
  { p: [[405,356],[402,385],[405,416]], w0: 5, w1: 0 },
].map(a => taper(a.p.map(CB), a.w0, a.w1));
const ponsLine = fitPath('M' + [[259,318],[281,315],[294,333],[298,362],[294,392],[281,411]].map(ST).map(p => p.join(' ')).join(' L'), { sigma: 4, error: 1.5, corner: 120, closed: false }).d;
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
<path d="${stemFit.d}" fill="${GROUND}" ${S(1.5)}/>${arbor.map(a => `<path d="${a}" fill="${INK}" fill-opacity=".92"/>`).join("")}<path d="${ponsLine}" fill="none" ${S(1, .8)}/></svg>`;
fs.writeFileSync(new URL('step9.html', OUT), `<!doctype html><body style="margin:0;background:${GROUND}"><div style="position:absolute;left:30px;top:20px">${fig}</div></body>`);
fs.writeFileSync(new URL('step9-shapes.json', OUT), JSON.stringify({ stem: stemFit.d, cereb: cbFit.d }));
