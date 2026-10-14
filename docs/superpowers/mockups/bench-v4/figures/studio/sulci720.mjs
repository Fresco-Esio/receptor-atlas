/* the sulci of Gray 720: dark regions inside the cortex outline, as ink fills. node sulci720.mjs [lumMax] [blur] */
import fs from 'node:fs';
import { trace720 } from './trace720.mjs';
import { sampleSub, figureSVG, GROUND, INK } from './editor/figure-model.mjs';
const fig = JSON.parse(fs.readFileSync('editor/figure.json', 'utf8'));
const cortex = fig.shapes.find(s => s.id === 'cortex');
const poly = sampleSub(cortex.subs[0], 4);
const [lumMax = 60, blur = 1] = process.argv.slice(2).map(Number);
const r = trace720([{ id: 's', mode: 'blobs', poly, blur, lumMax, erode: +(process.argv[4] ?? 2.5), open: +(process.argv[5] ?? 0.7), close: 0.3, minArea: +(process.argv[6] ?? 6), sigma: 0.9, step: 1.6 }], { shot: 'sulci720' });
console.log(r.stats.s, Object.keys(r.paths).length);
fs.writeFileSync('out/sulci720.json', JSON.stringify(r.paths));
const u = fig.underlay;
const show = (ul) => `<!doctype html><body style="margin:0;background:${GROUND}"><svg width="1030" height="820" viewBox="0 0 1030 820">${ul ? `<image href="../../source-grays/Gray720.png" x="${u.x}" y="${u.y}" width="${u.w}" height="${u.h}" opacity=".9" preserveAspectRatio="none"/>` : ''}
<g>${figureSVG({ shapes: fig.shapes.filter(s => s.id === 'cortex') })}</g>${Object.values(r.paths).map(d => `<path d="${d}" fill="${ul ? '#00e5ff' : INK}" fill-opacity="${ul ? .55 : .92}"/>`).join('')}</svg></body>`;
const tag = process.argv[7] || ''; fs.writeFileSync('out/sulci720' + tag + '.html', show(false)); fs.writeFileSync('out/sulci720' + tag + '-ul.html', show(true)); fs.writeFileSync('out/sulci720' + tag + '.json', JSON.stringify(r.paths));
