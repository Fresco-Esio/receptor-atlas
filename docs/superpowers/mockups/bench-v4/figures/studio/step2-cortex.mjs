/* Step 2: Gray 727 alone, mirrored (frontal pole left), in the bench's ink on the drug-class ground.
   Two sulcus treatments side by side: the plate's own tapered fills, and fitted centre-line strokes. */
import fs from 'node:fs';
import { read727, mapPath, fitPath, OUT } from './lib.mjs';
const paths = read727();
const MIRROR = [-1, 0, 0, 1, 1026, 0];
const INK = 'oklch(90% 0.02 80)', GROUND = 'oklch(26% 0.065 25)';
const fitted = d => fitPath(d, { sigma: 0.8, error: 0.6, corner: 70 }).d;
function layer(mode) {
  return paths.map(p => {
    const d = mapPath(p.d, MIRROR);
    if (p.outline) return `<path d="${fitted(d)}" fill="none" stroke="${INK}" stroke-width="1.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>`;
    if (p.grey) return `<path d="${fitted(d)}" fill="${INK}" fill-opacity=".10" stroke="${INK}" stroke-width="1" vector-effect="non-scaling-stroke"/>`;
    if (p.filled) return mode === 'fill' ? `<path d="${d}" fill="${INK}" fill-opacity=".9"/>` : '';
    return `<path d="${fitted(d)}" fill="none" stroke="${INK}" stroke-width="1" stroke-opacity=".8" vector-effect="non-scaling-stroke" stroke-linecap="round"/>`;
  }).join('\n');
}
const html = `<!doctype html><body style="margin:0;background:${GROUND}">
<svg width="660" height="385" viewBox="0 0 1026 598" style="position:absolute;left:40px;top:40px">${layer('fill')}</svg>
<svg width="660" height="385" viewBox="0 0 1026 598" style="position:absolute;left:760px;top:40px">${layer('none')}</svg>
</body>`;
fs.writeFileSync(new URL('step2-cortex.html', OUT), html);
