/* midline structures traced from Gray 720: rough outlines (figure units) snapped onto the plate's edges */
import fs from 'node:fs';
import { trace720 } from './trace720.mjs';
import { figureSVG, parseSubs, GROUND } from './editor/figure-model.mjs';
import { fitPath } from '../../../tools/fitcurve.mjs';
const ell = (cx, cy, rx, ry, rot = 0, n = 14) => Array.from({ length: n }, (_, k) => { const a = 2 * Math.PI * k / n, c = Math.cos(rot), sn = Math.sin(rot), x = rx * Math.cos(a), y = ry * Math.sin(a); return [+(cx + x * c - y * sn).toFixed(1), +(cy + x * sn + y * c).toFixed(1)]; });
export const ROUGH = {
  callosum: { closed: true, r: 3, sigma: 3, pts: [[270,322],[280,300],[305,286],[350,275],[400,261],[440,246],[470,239],[500,240],[530,247],[570,264],[610,281],[640,300],[665,327],[676,357],[670,380],[645,386],[612,372],[600,350],[560,330],[520,318],[490,314],[465,320],[450,333],[447,342],[441,355],[434,366],[428,371],[421,368],[417,358],[412,355],[375,359],[325,356],[290,345]] },
  commissure: { closed: true, r: 2.5, sigma: 1.2, pts: ell(426, 366, 6, 10, 0.25) },
  chiasm: { closed: true, r: 3, sigma: 1.2, pts: ell(410, 462, 22, 7, -0.45) },
  mamillary: { closed: true, r: 3, sigma: 1.5, pts: ell(477, 415, 15, 12, -0.3) },
  pineal: { closed: true, r: 3, sigma: 1.2, pts: ell(585, 380, 10, 7, 0.4) },
  temporal: { closed: true, r: 5, sigma: 2.5, pts: [[300,504],[323,536],[364,547],[401,568],[439,561],[433,511],[450,461],[499,449],[514,451],[494,404],[527,381],[469,408],[405,453]] },
  septum: { closed: true, r: 4, pts: [[330,327],[350,312],[380,300],[415,290],[450,285],[462,300],[450,322],[415,332],[380,342],[350,345],[332,337]] },
};
const only = process.argv[2] ? process.argv[2].split(',') : Object.keys(ROUGH);
const r = trace720(only.map(id => ({ id, mode: ROUGH[id].mode || 'snap', points: ROUGH[id].pts, closed: ROUGH[id].closed, r: ROUGH[id].r, dark: ROUGH[id].dark })), { shot: 'internal720' });
const out = {};
for (const id of only) {
  const P = r.nodes[id], c = ROUGH[id].closed;
  out[id] = fitPath('M' + P.map(p => p.map(v => v.toFixed(2)).join(' ')).join(' L') + (c ? 'Z' : ''), { sigma: ROUGH[id].sigma ?? 1.5, error: 0.8, corner: 100, closed: c }).d;
}
const prev = fs.existsSync('out/internal720.json') ? JSON.parse(fs.readFileSync('out/internal720.json', 'utf8')) : {};
fs.writeFileSync('out/internal720.json', JSON.stringify({ ...prev, ...out }));
const all = { ...prev, ...out }, fig = JSON.parse(fs.readFileSync('editor/figure.json', 'utf8')), u = fig.underlay;
const rough = only.map(id => `<path d="M${ROUGH[id].pts.map(p => p.join(' ')).join(' L')}${ROUGH[id].closed ? 'Z' : ''}" fill="none" stroke="#ff0" stroke-width=".6" stroke-dasharray="2 2"/>`).join('');
fs.writeFileSync('out/internal720-ul.html', `<!doctype html><body style="margin:0;background:${GROUND}"><svg width="1030" height="820" viewBox="0 0 1030 820"><image href="../../source-grays/Gray720.png" x="${u.x}" y="${u.y}" width="${u.w}" height="${u.h}" preserveAspectRatio="none"/>${rough}${Object.values(all).map(d => `<path d="${d}" fill="none" stroke="#00e5ff" stroke-width="1.2"/>`).join('')}</svg></body>`);
