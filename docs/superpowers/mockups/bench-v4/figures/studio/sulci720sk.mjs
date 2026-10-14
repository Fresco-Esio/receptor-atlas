/* the sulci of Gray 720 as tapered strokes: dark regions inside the cortex outline, thinned to centre
   lines that keep the plate's groove widths. node sulci720sk.mjs [lumMax blur erode open minArea wk] */
import fs from 'node:fs';
import { trace720 } from './trace720.mjs';
import { sampleSub, figureSVG, parseSubs, GROUND } from './editor/figure-model.mjs';
import { fitPath } from '../../../tools/fitcurve.mjs';
const fig = JSON.parse(fs.readFileSync('editor/figure.json', 'utf8'));
const cortex = fig.shapes.find(s => s.id === 'cortex');
const [lumMax = 72, blur = 1.2, erode = 4, open = 0.8, minArea = 10, wk = 0.85] = process.argv.slice(2).map(Number);
const r = trace720([{ id: 's', mode: 'blobs', skeleton: true, poly: sampleSub(cortex.subs[0], 4), blur, lumMax, erode, open, close: 0.3, minArea, spur: 4, minLen: 3 }], { shot: 'sulci720sk' });
const gauss = (P, sg) => P.map((_, i) => { let a = 0, b = 0, ws = 0; for (let k = -6; k <= 6; k++) { const q = P[Math.min(P.length - 1, Math.max(0, i + k))], w = Math.exp(-k * k / (2 * sg * sg)); a += q[0] * w; b += q[1] * w; ws += w; } return [a / ws, b / ws]; });
const shapes = [], drop = { short: 0, loop: 0, rim: 0 };
const rim = sampleSub(cortex.subs[0], 2), nearRim = p => rim.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < RIM);
const [RIM = 8, MINL = 12] = [+process.argv[8] || 8, +process.argv[9] || 12];
for (const [id, q] of Object.entries(r.strokes)) {
  let P = q.pts.map(p => [p[0], p[1]]);
  const L = P.reduce((a, p, k) => k ? a + Math.hypot(p[0] - P[k - 1][0], p[1] - P[k - 1][1]) : 0, 0);
  if (L < MINL && (q.free[0] || q.free[1])) { drop.short++; continue; }
  if (Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]) < 4 && L < 40) { drop.loop++; continue; }
  if (P.filter(nearRim).length > 0.5 * P.length) { drop.rim++; continue; }
  const sm = gauss(P, 1.6); sm[0] = P[0]; sm[sm.length - 1] = P[P.length - 1];   // keep junction points exact
  const d = fitPath('M' + sm.map(p => p.map(v => v.toFixed(2)).join(' ')).join(' L'), { sigma: 0.5, error: 0.5, corner: 160, closed: false }).d;
  const W = gauss(q.pts.map(p => [p[2], 0]), 2).map(p => p[0]);
  const prof = Array.from({ length: 9 }, (_, k) => +Math.min(6.5, Math.max(0.8, W[Math.round(k / 8 * (W.length - 1))])).toFixed(2));
  shapes.push({ id: 'sulcus-' + id.slice(2), group: 'sulci', kind: 'taper', subs: parseSubs(d), prof, free: q.free, wk });
}
console.log(r.stats.s, shapes.length, 'strokes kept', drop);
fs.writeFileSync('out/sulci720sk.json', JSON.stringify(shapes));
const u = fig.underlay;
const page = ul => `<!doctype html><body style="margin:0;background:${GROUND}"><svg width="1030" height="820" viewBox="0 0 1030 820">${ul ? `<image href="../../source-grays/Gray720.png" x="${u.x}" y="${u.y}" width="${u.w}" height="${u.h}" opacity=".9" preserveAspectRatio="none"/>` : ''}${figureSVG({ shapes: [cortex].filter(() => !ul) })}${figureSVG({ shapes })}</svg></body>`;
fs.writeFileSync('out/sulci720sk.html', page(false)); fs.writeFileSync('out/sulci720sk-ul.html', page(true));
