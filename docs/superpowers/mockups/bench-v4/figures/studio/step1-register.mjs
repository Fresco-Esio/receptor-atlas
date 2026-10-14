/* Step 1: mirror Gray 727 (frontal pole to the left) and register it onto the cerebrum of Gray 720. */
import fs from 'node:fs';
import { read727, mapPath, sample, icp, bbox, compose, apply, OUT } from './lib.mjs';

const paths = read727();
const MIRROR = [-1, 0, 0, 1, 1026, 0];
const outline727 = sample(mapPath(paths.find(p => p.outline).d, MIRROR), 2);
const t720 = JSON.parse(fs.readFileSync(new URL('../trace/t1-paths.json', import.meta.url), 'utf8'));
const sil720 = sample(t720.paths.outline, 1.5);

/* compare only the dorsal arc and the two poles: the specimens differ below (temporal lobe vs brainstem) */
const A = outline727.filter(p => p[1] < 380);
const B = sil720.filter(([x, y]) => y < 300 || (x < 60 && y < 330) || (x > 530 && y < 400));
const a = bbox(A), b = bbox(B), s = (b.x1 - b.x0) / (a.x1 - a.x0);
const init = [s, 0, 0, s, b.x0 - a.x0 * s, b.y0 - a.y0 * s];
const { m, err } = icp(A, B, init);
const M = compose(m, MIRROR);
console.log('scale', Math.hypot(m[0], m[1]).toFixed(4), 'rot deg', (Math.atan2(m[1], m[0]) * 180 / Math.PI).toFixed(2), 'mean err', err.toFixed(2), 'plate px');
fs.writeFileSync(new URL('register.json', OUT), JSON.stringify({ M, err }));

const draw = paths.map(p => {
  const d = mapPath(p.d, M);
  if (p.outline) return `<path d="${d}" fill="none" stroke="#f2ead8" stroke-width="1.6" vector-effect="non-scaling-stroke"/>`;
  if (p.filled) return `<path d="${d}" fill="#f2ead8" stroke="none"/>`;
  if (p.grey) return `<path d="${d}" fill="#f2ead8" fill-opacity=".18" stroke="#f2ead8" stroke-width="1" vector-effect="non-scaling-stroke"/>`;
  return `<path d="${d}" fill="none" stroke="#f2ead8" stroke-width="1" vector-effect="non-scaling-stroke"/>`;
}).join('\n');
const page = (under) => `<!doctype html><body style="margin:0;background:#3a1716"><svg width="1500" height="1315" viewBox="0 0 600 526">${under ? '<image href="../../source-grays/Gray720.png" width="600" height="526" opacity=".5"/>' : ''}
<path d="${t720.paths.outline}" fill="none" stroke="#ff6a4d" stroke-width="1.2" vector-effect="non-scaling-stroke" ${under ? '' : 'opacity=".0"'}/>
${draw}</svg></body>`;
fs.writeFileSync(new URL('step1-overlay.html', OUT), page(true));
fs.writeFileSync(new URL('step1-alone.html', OUT), page(false));
