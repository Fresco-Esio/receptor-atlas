/* Step 4: brainstem attached at Gray 727's cut surface, cerebellum tucked under the occipital lobe's inferior border.
   Shapes read off Gray 720 (plate px), mapped into the 727 frame with Fig. 720's proportions. */
import fs from 'node:fs';
import { read727, mapPath, fitPath, OUT } from './lib.mjs';
const paths = read727();
const MIRROR = [-1, 0, 0, 1, 1026, 0];
const SX = 1.71;                                   /* hemisphere-length ratio 727 : 720 */
const X = x => 19 + (x - 5) * SX;
const stemY = y => 372 + (y - 272) * 2.0;          /* midbrain top at the cut, medulla cut at ~738 */
const cbY = y => 492 + (y - 283) * SX * 0.93;      /* cerebellar top under the tentorial border */
const P720 = {
  stem: [[285, 276], [272, 290], [258, 318], [248, 338], [243, 357], [244, 378], [250, 396], [260, 408], [272, 414], [279, 420], [284, 434], [289, 448], [292, 456],
         [338, 456], [337, 430], [334, 400], [333, 370], [333, 340], [332, 312], [336, 293], [330, 281], [318, 273], [300, 271]],
  pons: [[259, 318], [281, 315], [294, 333], [298, 362], [294, 392], [281, 411]],
  cereb: [[343, 300], [356, 289], [375, 284], [400, 283], [425, 286], [447, 295], [466, 310], [482, 328], [495, 350], [500, 375], [500, 400], [496, 425], [487, 447], [470, 462],
          [445, 470], [417, 472], [390, 474], [366, 470], [349, 460], [341, 442], [338, 420], [337, 398], [339, 378], [350, 362], [341, 345], [338, 322]],
  arbor: [[[352, 360], [380, 350], [410, 350], [436, 357]], [[396, 350], [414, 333], [428, 314]], [[410, 351], [440, 345], [464, 338]], [[418, 356], [444, 372], [462, 394]], [[398, 356], [418, 382], [430, 408]]],
};
const map = (pts, fy) => pts.map(([x, y]) => [X(x), fy(y)]);
const poly = (pts, closed) => 'M' + pts.map(p => p.map(v => v.toFixed(2)).join(' ')).join(' L') + (closed ? 'Z' : '');
const fit = (d, o = {}) => fitPath(d, { sigma: 4, error: 1.5, corner: 80, ...o }).d;
const INK = 'oklch(90% 0.02 80)', GROUND = 'oklch(26% 0.065 25)';
const S = (w, op = 1) => `fill="none" stroke="${INK}" stroke-width="${w}" stroke-opacity="${op}" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"`;
const cortex = paths.map(p => {
  const d = mapPath(p.d, MIRROR);
  if (p.outline) return `<path d="${fitPath(d, { sigma: 0.8, error: 0.6, corner: 70 }).d}" fill="${GROUND}" stroke="${INK}" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`;
  if (p.grey) return '';
  if (p.filled) return `<path d="${fitPath(d, { sigma: 0.6, error: 0.5, corner: 40 }).d}" fill="${INK}" fill-opacity=".92"/>`;
  return `<path d="${fitPath(d, { sigma: 0.8, error: 0.6, corner: 70 }).d}" ${S(1, .8)}/>`;
}).join('\n');
const stem = `
<path d="${fit(poly(map(P720.cereb, cbY), true))}" fill="${GROUND}" ${S(1.5).replace('fill="none" ', '')}/>
${P720.arbor.map(a => `<path d="${fit(poly(map(a, cbY), false), { sigma: 3 })}" ${S(1, .75)}/>`).join('')}
<path d="${fit(poly(map(P720.stem, stemY), true), { corner: 60 })}" fill="${GROUND}" ${S(1.5).replace('fill="none" ', '')}/>
<path d="${fit(poly(map(P720.pons, stemY), false))}" ${S(1, .8)}/>`;
const fig = `<svg width="900" height="720" viewBox="0 0 1030 820">${cortex}${stem}</svg>`;
fs.writeFileSync(new URL('step4.html', OUT), `<!doctype html><body style="margin:0;background:${GROUND}"><div style="position:absolute;left:30px;top:20px">${fig}</div></body>`);
fs.writeFileSync(new URL('step4-fig.svg', OUT), fig);
