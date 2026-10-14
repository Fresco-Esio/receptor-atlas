/* tidy the merged figure: the cortex keeps only its outer silhouette (the midline shapes draw the inner edge,
   so no double lines), and the thalamus' top is tucked under the callosum. */
import fs from 'node:fs';
import { sampleSub } from './editor/figure-model.mjs';
const F = 'editor/figure.json', fig = JSON.parse(fs.readFileSync(F, 'utf8'));
const by = id => fig.shapes.find(s => s.id === id);
const inside = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const cx = by('cortex').subs[0], n = cx.nodes;
const k = n.findIndex(q => Math.hypot(q.p[0] - 772, q.p[1] - 470) < 3);
if (k < 0) throw new Error('cortex node 772,470 not found');
/* keep only the outer silhouette as a stroke: the inner edge is drawn by the callosum, thalamus, stem and cerebellum */
cx.nodes = n.slice(0, k + 1); cx.closed = false;
/* the thalamus top: nodes above y 380 move up 10 so its edge runs inside the callosum */
for (const q of by('thalamus').subs[0].nodes) if (q.p[1] < 380 && q.p[0] > 470) for (const v of [q.p, q.i, q.o]) v[1] -= 10;
fs.writeFileSync(F, JSON.stringify(fig));
