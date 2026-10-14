/* Step 10: cerebellum nested under the occipital lobe (drawn behind the cortex, 720 proportions),
   brainstem running up into the diencephalic cut, tectum, a branching arbor vitae. */
import fs from 'node:fs';
import { read727, mapPath, fitPath, taper, OUT } from './lib.mjs';
const paths = read727(), MIRROR = [-1, 0, 0, 1, 1026, 0];
const N = JSON.parse(fs.readFileSync(new URL('snap1-nodes.json', OUT), 'utf8'));
const k = 1.71, top720 = [305, 272], CUT = [528, 392];
const ST = ([x, y]) => { const [a, b] = [x, y]; return [CUT[0] + (a - top720[0]) * k, CUT[1] + (b - top720[1]) * k]; };
const stem = N.stem.map(ST);
const stemBack = Math.max(...stem.filter(p => p[1] < 560).map(p => p[0]));
/* cerebellum: uniform scale (720 aspect); width 1.7x the brainstem's; top hidden behind the occipital lobe */
const bx = N.cereb.map(p => p[0]), by = N.cereb.map(p => p[1]);
const [x0, x1, y0, y1] = [Math.min(...bx), Math.max(...bx), Math.min(...by), Math.max(...by)];
const stemW = Math.max(...stem.map(p => p[0])) - Math.min(...stem.map(p => p[0]));
const HEM = 997 / 583; const sc = HEM, L = stemBack + 4, T = 737 - (y1 - y0) * HEM;
const CB = ([x, y]) => [L + (x - x0) * sc, T + (y - y0) * sc];
const cb = N.cereb.map(CB);
console.log('cerebellum box', L.toFixed(0), T, (L + (x1 - x0) * sc).toFixed(0), (T + (y1 - y0) * sc).toFixed(0), 'stem bottom', Math.max(...stem.map(p => p[1])).toFixed(0));
/* arbor vitae (Gray 720 px): a trunk from the fastigium with branches that start ON it and thin to points */
const trunk = [[352, 360], [372, 355], [396, 352], [420, 353], [442, 358]];
const at = t => { const i = Math.min(trunk.length - 2, Math.floor(t * (trunk.length - 1))), f = t * (trunk.length - 1) - i; return [trunk[i][0] + (trunk[i + 1][0] - trunk[i][0]) * f, trunk[i][1] + (trunk[i + 1][1] - trunk[i][1]) * f]; };
const branches = [
  { from: .30, to: [[387, 330], [392, 304]], w: 4 }, { from: .55, to: [[420, 330], [438, 308]], w: 4 },
  { from: .80, to: [[452, 334], [470, 318]], w: 3.4 }, { from: 1, to: [[466, 352], [490, 350]], w: 3.6 },
  { from: .85, to: [[455, 375], [474, 400]], w: 3.6 }, { from: .55, to: [[412, 380], [416, 412]], w: 4 },
  { from: .30, to: [[384, 382], [380, 410]], w: 3.4 },
];
const twig = (p0, p1, f, dir, len) => { const q = [p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f]; const ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) + dir; return [q, [q[0] + Math.cos(ang) * len, q[1] + Math.sin(ang) * len]]; };
const arbor = [taper(trunk.map(CB), 8, 3)];
for (const b of branches) {
  const s = at(b.from), pts = [s, ...b.to];
  arbor.push(taper(pts.map(CB), b.w, 0));
  for (const [f, dir] of [[.45, .7], [.7, -.7]]) { const [a, c] = twig(pts[0], pts[pts.length - 1], f, dir, 11); arbor.push(taper([a, c].map(CB), 2.2, 0)); }
}
/* tectum: the colliculi as two small bumps behind the midbrain top, aqueduct implied */
const colliculi = [[[331, 284], [337, 288], [336, 295]], [[336, 297], [340, 302], [335, 308]]].map(c => taper(c.map(ST), 0, 0, 1.6));
const ponsLine = fitPath('M' + [[259, 318], [281, 315], [294, 333], [298, 362], [294, 392], [281, 411]].map(ST).map(p => p.join(' ')).join(' L'), { sigma: 4, error: 1.5, corner: 120, closed: false }).d;
const d = pts => 'M' + pts.map(p => p.map(v => v.toFixed(2)).join(' ')).join(' L') + 'Z';
const INK = 'oklch(90% 0.02 80)', GROUND = 'oklch(26% 0.065 25)';
const S = (w, op = 1) => `stroke="${INK}" stroke-width="${w}" stroke-opacity="${op}" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"`;
const cut = paths.find(p => p.grey);
const cortex = paths.map(p => {
  const dd = mapPath(p.d, MIRROR);
  if (p.outline) return `<path d="${fitPath(dd, { sigma: 0.8, error: 0.6, corner: 70 }).d}" fill="${GROUND}" ${S(1.5)}/>`;
  if (p.grey) return '';
  if (p.filled) return `<path d="${fitPath(dd, { sigma: 0.6, error: 0.5, corner: 40 }).d}" fill="${INK}" fill-opacity=".92"/>`;
  return `<path d="${fitPath(dd, { sigma: 0.8, error: 0.6, corner: 70 }).d}" fill="none" ${S(1, .8)}/>`;
}).join('\n');
const cbFit = fitPath(d(cb), { sigma: 8, error: 3, corner: 120 }).d;
const stemFit = fitPath(d(stem), { sigma: 6, error: 2.5, corner: 75 }).d;
const cutD = fitPath(mapPath(cut.d, MIRROR), { sigma: 0.8, error: 0.6, corner: 70 }).d;
const cbR = L + (x1 - x0) * sc;
/* occipital drape: the lobe's posterior-inferior edge continued down behind the cerebellum, as in Gray 720 */
const drapeEdge = fitPath('M1006 400 C1012 470 990 540 ' + (cbR + 30).toFixed(1) + ' 585 C' + (cbR + 8).toFixed(1) + ' 598 ' + (cbR - 8).toFixed(1) + ' 600 ' + (cbR - 16).toFixed(1) + ' 598', { sigma: 0.5, error: 0.5, corner: 170, closed: false }).d;
const drape = '<path d="' + drapeEdge + ' L' + (cbR - 40).toFixed(1) + ' 520 L900 470 L1006 400Z" fill="' + GROUND + '" stroke="none"/><path d="' + drapeEdge + '" fill="none" ' + S(1.5) + '/>';
export const FIG = `
<g class="cerebellum"><path d="${cbFit}" fill="${GROUND}" ${S(1.5)}/>${arbor.map(a => `<path d="${a}" fill="${INK}" fill-opacity=".9"/>`).join('')}</g>
<g class="cortex">${cortex}</g>${drape}
<g class="stem"><path d="${stemFit}" fill="${GROUND}" ${S(1.5)}/><path d="${ponsLine}" fill="none" ${S(1, .8)}/>${colliculi.map(c => `<path d="${c}" fill="${INK}" fill-opacity=".9"/>`).join('')}</g>
<g class="cut"><path d="${cutD}" fill="${GROUND}" ${S(1, .9)}/></g>`;
const fig = `<svg width="900" height="720" viewBox="0 0 1030 820">${FIG}</svg>`;
fs.writeFileSync(new URL('step11.html', OUT), `<!doctype html><body style="margin:0;background:${GROUND}"><div style="position:absolute;left:30px;top:20px">${fig}</div></body>`);
