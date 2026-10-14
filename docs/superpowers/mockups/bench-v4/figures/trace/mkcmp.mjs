import { fitPath } from '../../../tools/fitcurve.mjs';
import fs from 'node:fs';
const t = JSON.parse(fs.readFileSync(new URL('./t1-paths.json', import.meta.url)));
const raw = t.paths.outline;
const fit = fitPath(raw, { sigma: 1.2, error: 0.8, corner: 60 });
const html = `<!doctype html><body style="margin:0;background:#141210"><svg width="1800" height="1578" viewBox="0 0 600 526"><image href="../source-grays/Gray720.png" width="600" height="526" opacity="0.35"/><path d="${raw}" fill="none" stroke="#e44" stroke-width="1" vector-effect="non-scaling-stroke"/><path d="${fit.d}" fill="none" stroke="#eee" stroke-width="1.4" vector-effect="non-scaling-stroke"/></svg></body>`;
fs.writeFileSync(new URL('./fitcmp.html', import.meta.url), html);
console.log(fit.segments, fit.corners);
