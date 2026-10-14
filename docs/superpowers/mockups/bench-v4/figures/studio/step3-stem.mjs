/* Step 3: brainstem and cerebellum, read off Gray 720 (plate px), carried into the Gray 727 frame by the
   similarity that maps 720's genu and splenium onto 727's, then curve-fitted and drawn over the cortex. */
import fs from 'node:fs';
import { read727, mapPath, fitPath, apply, OUT } from './lib.mjs';
const paths = read727();
const MIRROR = [-1, 0, 0, 1, 1026, 0];

/* similarity from two point pairs */
function sim2(a1, a2, b1, b2) {
  const va = [a2[0] - a1[0], a2[1] - a1[1]], vb = [b2[0] - b1[0], b2[1] - b1[1]];
  const s = Math.hypot(...vb) / Math.hypot(...va), th = Math.atan2(vb[1], vb[0]) - Math.atan2(va[1], va[0]);
  const c = Math.cos(th) * s, sn = Math.sin(th) * s;
  return [c, sn, -sn, c, b1[0] - (c * a1[0] - sn * a1[1]), b1[1] - (sn * a1[0] + c * a1[1])];
}
const T = sim2([132, 247], [397, 263], [212.2, 337.6], [704.4, 334.7]);
console.log('720 callosum top ->', apply(T, [260, 188]).map(v => v.toFixed(1)), '(727 top is 422.7, 230.2)');

/* outlines in Gray 720 plate px (read on a 10 px grid) */
const P = {
  stem: [[300, 273], [282, 276], [272, 288], [266, 302], [257, 320], [248, 338], [243, 357], [244, 375], [248, 392], [256, 405], [266, 412], [276, 418], [282, 432], [287, 446], [291, 455],
         [338, 455], [336, 430], [334, 405], [333, 380], [332, 352], [331, 325], [332, 298], [330, 282], [318, 274]],
  pons: [[262, 318], [282, 313], [295, 330], [297, 360], [293, 392], [280, 410]],
  cereb: [[340, 316], [345, 300], [356, 289], [375, 284], [400, 283], [425, 286], [447, 295], [466, 310], [482, 328], [495, 350], [500, 375], [500, 400], [496, 425], [487, 447], [470, 462],
          [445, 470], [417, 472], [390, 474], [366, 470], [349, 460], [341, 442], [338, 420], [337, 398], [339, 378], [342, 360], [340, 340]],
  v4: [[334, 322], [348, 340], [364, 357], [348, 372], [336, 395]],
  arbor: [[[364, 357], [390, 349], [412, 350], [434, 357]], [[400, 350], [418, 334], [430, 318]], [[412, 352], [440, 345], [462, 340]], [[420, 356], [444, 372], [462, 392]], [[400, 356], [420, 380], [432, 405]]],
};
const poly = (pts, closed) => 'M' + pts.map(p => apply(T, p).map(v => v.toFixed(2)).join(' ')).join(' L') + (closed ? 'Z' : '');
const fit = (d, o = {}) => fitPath(d, { sigma: 2.5, error: 1.2, corner: 80, ...o }).d;
const INK = 'oklch(90% 0.02 80)', GROUND = 'oklch(26% 0.065 25)';
const cortex = paths.map(p => {
  const d = mapPath(p.d, MIRROR);
  if (p.outline) return `<path d="${fitPath(d, { sigma: 0.8, error: 0.6, corner: 70 }).d}" fill="${GROUND}" stroke="${INK}" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`;
  if (p.grey) return '';
  if (p.filled) return `<path d="${fitPath(d, { sigma: 0.6, error: 0.5, corner: 40 }).d}" fill="${INK}" fill-opacity=".9"/>`;
  return `<path d="${fitPath(d, { sigma: 0.8, error: 0.6, corner: 70 }).d}" fill="none" stroke="${INK}" stroke-width="1" stroke-opacity=".8" vector-effect="non-scaling-stroke" stroke-linecap="round"/>`;
}).join('\n');
const stem = `
<path d="${fit(poly(P.cereb, true))}" fill="${GROUND}" stroke="${INK}" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
<path d="${fit(poly(P.stem, true), { corner: 60 })}" fill="${GROUND}" stroke="${INK}" stroke-width="1.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
<path d="${fit(poly(P.pons, false))}" fill="none" stroke="${INK}" stroke-width="1" stroke-opacity=".8" vector-effect="non-scaling-stroke"/>
<path d="${fit(poly(P.v4, false), { corner: 50 })}" fill="none" stroke="${INK}" stroke-width="1" stroke-opacity=".8" vector-effect="non-scaling-stroke"/>
${P.arbor.map(a => `<path d="${fit(poly(a, false), { sigma: 1.5 })}" fill="none" stroke="${INK}" stroke-width="1" stroke-opacity=".7" vector-effect="non-scaling-stroke" stroke-linecap="round"/>`).join('')}`;
const Tm = `matrix(${T.map(v => v.toFixed(5)).join(' ')})`;
const svg = under => `<svg width="900" height="560" viewBox="0 0 1030 640">${under ? `<image href="../../source-grays/Gray720.png" width="600" height="526" transform="${Tm}" opacity=".55"/>` : ''}${under ? '' : cortex}${stem}</svg>`;
fs.writeFileSync(new URL('step3.html', OUT), `<!doctype html><body style="margin:0;background:${GROUND}"><div style="position:absolute;left:20px;top:20px">${svg(false)}</div><div style="position:absolute;left:940px;top:20px">${svg(true)}</div></body>`);
