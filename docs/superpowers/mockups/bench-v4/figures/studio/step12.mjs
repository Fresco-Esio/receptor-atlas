/* Step 10: cerebellum nested under the occipital lobe (drawn behind the cortex, 720 proportions),
   brainstem running up into the diencephalic cut, tectum, a branching arbor vitae. */
import fs from 'node:fs';
import { read727, mapPath, fitPath, taper, sample, OUT } from './lib.mjs';
const paths = read727(), MIRROR = [-1, 0, 0, 1, 1026, 0];
const N = JSON.parse(fs.readFileSync(new URL('snap1-nodes.json', OUT), 'utf8'));
const k = 1.46, top720 = [305, 272], CUT = [528, 392];
const ST = ([x, y]) => { const [a, b] = y > 425 ? [x + (y - 425) * 0.15, y + (y - 425) * 1.1] : [x, y]; return [CUT[0] + (a - top720[0]) * k, CUT[1] + (b - top720[1]) * k]; };
const stem = N.stem.map(ST);
const stemBack = Math.max(...stem.filter(p => p[1] < 560).map(p => p[0]));
/* cerebellum: uniform scale (720 aspect); width 1.7x the brainstem's; top hidden behind the occipital lobe */
const bx = N.cereb.map(p => p[0]), by = N.cereb.map(p => p[1]);
const [x0, x1, y0, y1] = [Math.min(...bx), Math.max(...bx), Math.min(...by), Math.max(...by)];
const stemW = Math.max(...stem.map(p => p[0])) - Math.min(...stem.map(p => p[0]));
const sc = 1.3, L = stemBack - 30, T = 470;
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
/* fourth ventricle: a narrow tent off the back of the pons; its apex (fastigium) is where the arbor's trunk begins */
const backAt = v => Math.max(...stem.filter(p => Math.abs(p[1] - v) < 8).map(p => p[0]));
const tv = CB(trunk[0])[1], apex = [backAt(tv) + 40, tv];
const b1 = [backAt(tv - 52) - 4, tv - 52], b2 = [backAt(tv + 60) - 4, tv + 60];
const bow = (p, q, f, off) => { const dx = q[0] - p[0], dy = q[1] - p[1], L2 = Math.hypot(dx, dy); return [p[0] + dx * f - dy / L2 * off, p[1] + dy * f + dx / L2 * off]; };
const edge = fitPath('M' + [b1, bow(b1, apex, .5, -5), apex, bow(apex, b2, .5, -5), b2].map(p => p.join(' ')).join(' L'), { sigma: .5, error: .6, corner: 60, closed: false }).d;
const v4 = { edge, fill: edge + ' Z' };
const T2 = [apex, ...trunk.slice(2).map(CB)];
const cen = CB([(x0 + x1) / 2, (y0 + y1) / 2]);
const out = p => [cen[0] + (p[0] - cen[0]) * 1.18, cen[1] + (p[1] - cen[1]) * 1.18];
const at2 = t => { const n = T2.length - 1, i = Math.min(n - 1, Math.floor(t * n)), f = t * n - i; return [T2[i][0] + (T2[i + 1][0] - T2[i][0]) * f, T2[i][1] + (T2[i + 1][1] - T2[i][1]) * f]; };
const arbor = [taper(T2, 7, 3)];
for (const b of branches) {
  const s = at(b.from), pts = [s, ...b.to];
  arbor.push(taper([at2(b.from), ...b.to.map(CB).map(out)], b.w, 0));
}
/* tectum: the colliculi as two small bumps behind the midbrain top, aqueduct implied */
const colliculi = [[[331, 284], [337, 288], [336, 295]], [[336, 297], [340, 302], [335, 308]]].map(c => taper(c.map(ST), 0, 0, 1.6));
const ponsLine = fitPath('M' + [[259, 318], [281, 315], [294, 333], [298, 362], [294, 392], [281, 411]].map(ST).map(p => p.join(' ')).join(' L'), { sigma: 4, error: 1.5, corner: 120, closed: false }).d;
const d = pts => 'M' + pts.map(p => p.map(v => v.toFixed(2)).join(' ')).join(' L') + 'Z';
const INK = 'oklch(90% 0.02 80)', GROUND = 'oklch(26% 0.065 25)';
const S = (w, op = 1) => `stroke="${INK}" stroke-width="${w}" stroke-opacity="${op}" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"`;
const cut = paths.find(p => p.grey);
const sm = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
/* absolute-coordinate paths only (mapPath output): numbers alternate x, y */
const WARP = (d, A = 80, a = 720, b = 920) => { let x = 0, i = 0; return d.replace(/-?\d*\.?\d+(e-?\d+)?/g, n => { n = +n; if (i++ % 2 === 0) { x = n; return n.toFixed(2); } return (n + A * sm(a, b, x) * sm(300, 499, n)).toFixed(2); }); };
/* the long inferior sulcus (727 path 35): once warped, its posterior tip curls into a heavy hook.
   Rebuild it as a tapered stroke along its centre line and end it at u 905, before the curl. */
const S35 = (() => {
  const pts = sample(WARP(mapPath(paths[35].d, MIRROR)), 1), bins = new Map();
  for (const [x, y] of pts) { const b = Math.round(x / 8) * 8; if (!bins.has(b)) bins.set(b, []); bins.get(b).push(y); }
  const rows = [...bins].filter(([b]) => b <= 905).sort((a, b) => a[0] - b[0]).map(([b, ys]) => [b, Math.min(...ys), Math.max(...ys)]);
  const centre = rows.map(([b, lo, hi]) => [b, (lo + hi) / 2]);
  const thick = rows.map(r => r[2] - r[1]).sort((a, b) => a - b), w = Math.min(7, thick[Math.floor(thick.length / 2)]);
  return { centre, w };
})();
console.log('sulcus 35 centre', S35.centre.length, 'pts, width', S35.w.toFixed(1));
const cortex = paths.map(p => {
  const dd = WARP(mapPath(p.d, MIRROR));
  if (p.outline) return `<path d="${fitPath(WARP(mapPath(p.d, MIRROR), 115, 670, 860), { sigma: 0.8, error: 0.6, corner: 70 }).d}" fill="${GROUND}" ${S(1.5)}/>`;
  if (p.grey) return '';
  if (p.i === 35) return `<path d="${taper(S35.centre, 1, 0, S35.w)}" fill="${INK}" fill-opacity=".92"/>`;
  if (p.filled) return `<path d="${fitPath(dd, { sigma: 0.6, error: 0.5, corner: 40 }).d}" fill="${INK}" fill-opacity=".92"/>`;
  return `<path d="${fitPath(dd, { sigma: 0.8, error: 0.6, corner: 70 }).d}" fill="none" ${S(1, .8)}/>`;
}).join('\n');
const cbFit = fitPath(d(cb), { sigma: 11, error: 2.5, corner: 140 }).d;
const stemFit = fitPath(d(stem), { sigma: 6, error: 2.5, corner: 75 }).d;
const cutD = fitPath(mapPath(cut.d, MIRROR), { sigma: 0.8, error: 0.6, corner: 70 }).d;
/* fourth ventricle: a tent off the back of the pons, its apex (fastigium) where the arbor's trunk begins */
export const FIG = `
<g class="cortex">${cortex}</g>
<g class="cerebellum"><path d="${cbFit}" fill="${GROUND}" ${S(1.5)}/>${arbor.map(a => `<path d="${a}" fill="${INK}" fill-opacity=".9"/>`).join('')}</g>
<g class="v4"><path d="${v4.fill}" fill="${GROUND}"/><path d="${v4.edge}" fill="none" ${S(1.2)}/></g>
<g class="stem"><path d="${stemFit}" fill="${GROUND}" ${S(1.5)}/><path d="${ponsLine}" fill="none" ${S(1, .8)}/></g>
<g class="cut"><path d="${cutD}" fill="${GROUND}" ${S(1, .9)}/></g>`;
const fig = `<svg width="900" height="720" viewBox="0 0 1030 820">${FIG}</svg>`;
fs.writeFileSync(new URL('step12.html', OUT), `<!doctype html><body style="margin:0;background:${GROUND}"><div style="position:absolute;left:30px;top:20px">${fig}</div></body>`);

/* seed for the handle editor: the same shapes, as editable nodes (editor/figure-model.mjs) */
const { parseSubs } = await import('./editor/figure-model.mjs');
const shapes = [], add = (id, group, kind, d, extra = {}) => shapes.push({ id, group, kind, subs: parseSubs(d), ...extra });
const open = pts => fitPath('M' + pts.map(p => p.join(' ')).join(' L'), { sigma: 2, error: 0.8, corner: 120, closed: false }).d;
paths.forEach(p => {
  const dd = WARP(mapPath(p.d, MIRROR));
  if (p.outline) add('cortex', 'cortex', 'region', fitPath(WARP(mapPath(p.d, MIRROR), 115, 670, 860), { sigma: 0.8, error: 0.6, corner: 70 }).d);
  else if (p.grey) return;
  else if (p.i === 35) add('sulcus-35', 'sulci', 'taper', open(S35.centre), { w0: 1, w1: 0, mid: S35.w });
  else if (p.filled) add('sulcus-' + p.i, 'sulci', 'sulcus', fitPath(dd, { sigma: 0.6, error: 0.5, corner: 40 }).d);
  else add('line-' + p.i, 'sulci', 'line', fitPath(dd, { sigma: 0.8, error: 0.6, corner: 70 }).d);
});
add('cerebellum', 'cerebellum', 'region', cbFit);
add('arbor-trunk', 'arbor', 'taper', open(T2), { w0: 7, w1: 3 });
branches.forEach((b, i) => add('arbor-' + (i + 1), 'arbor', 'taper', open([at2(b.from), ...b.to.map(CB).map(out)]), { w0: b.w, w1: 0 }));
add('ventricle-4', 'stem', 'tent', v4.edge);
add('stem', 'stem', 'region', stemFit);
add('pons-line', 'stem', 'line', ponsLine);
add('cut', 'cut', 'cut', cutD);
const seed = { viewBox: [0, 0, 1030, 820], underlay: { src: '../../source-grays/Gray720.png', x: CUT[0] - top720[0] * k, y: CUT[1] - top720[1] * k, w: 600 * k, h: 526 * k, opacity: 0.35, on: false }, shapes };
fs.writeFileSync(new URL('../editor/figure-seed.json', OUT), JSON.stringify(seed));
console.log('seed', shapes.length, 'shapes,', shapes.reduce((a, s) => a + s.subs.reduce((b, u) => b + u.nodes.length, 0), 0), 'nodes');
