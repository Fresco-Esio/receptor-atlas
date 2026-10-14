/* Step 5: brainstem and cerebellum drawn directly in the 727 frame (units of the 1026-wide plate),
   proportions after Gray 720: the stem tilts back as it descends, the pons bulges forward,
   the cerebellum hugs the stem across the fourth ventricle and sits under the tentorial border. */
import fs from 'node:fs';
import { read727, mapPath, fitPath, OUT } from './lib.mjs';
const paths = read727();
const MIRROR = [-1, 0, 0, 1, 1026, 0];
export const SHAPES = {
  stem: [[478, 395], [468, 430], [455, 470], [442, 500], [433, 545], [438, 590], [456, 624], [478, 640], [492, 680], [507, 725], [519, 765],
         [558, 770], [596, 767], [589, 720], [583, 670], [585, 600], [590, 540], [595, 480], [600, 440], [599, 412], [586, 390], [540, 382], [505, 386]],
  pons: [[455, 470], [500, 466], [523, 512], [528, 570], [512, 612], [480, 638]],
  cereb: [[612, 452], [650, 468], [720, 490], [800, 498], [880, 500], [945, 506], [976, 540], [986, 600], [976, 665], [946, 720], [896, 760], [830, 784], [760, 790], [700, 778],
          [655, 752], [626, 718], [616, 690], [622, 652], [640, 612], [662, 586], [632, 560], [616, 522], [609, 486]],
  arbor: [[[664, 586], [700, 585], [760, 590], [820, 600]], [[740, 588], [775, 552], [815, 524]], [[820, 600], [878, 572], [925, 556]], [[800, 600], [858, 646], [898, 688]],
          [[732, 592], [760, 650], [772, 712]], [[700, 586], [716, 545], [730, 512]]],
};
const poly = (pts, closed) => 'M' + pts.map(p => p.join(' ')).join(' L') + (closed ? 'Z' : '');
const fit = (d, o = {}) => fitPath(d, { sigma: 3, error: 1.2, corner: 75, ...o }).d;
const INK = 'oklch(90% 0.02 80)', GROUND = 'oklch(26% 0.065 25)';
const S = (w, op = 1) => `stroke="${INK}" stroke-width="${w}" stroke-opacity="${op}" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"`;
const cortex = paths.map(p => {
  const d = mapPath(p.d, MIRROR);
  if (p.outline) return `<path d="${fitPath(d, { sigma: 0.8, error: 0.6, corner: 70 }).d}" fill="${GROUND}" ${S(1.5)}/>`;
  if (p.grey) return '';
  if (p.filled) return `<path d="${fitPath(d, { sigma: 0.6, error: 0.5, corner: 40 }).d}" fill="${INK}" fill-opacity=".92"/>`;
  return `<path d="${fitPath(d, { sigma: 0.8, error: 0.6, corner: 70 }).d}" fill="none" ${S(1, .8)}/>`;
}).join('\n');
const stem = `
<path d="${fit(poly(SHAPES.cereb, true), { corner: 60 })}" fill="${GROUND}" ${S(1.5)}/>
${SHAPES.arbor.map(a => `<path d="${fit(poly(a, false), { sigma: 2 })}" fill="none" ${S(1, .7)}/>`).join('')}
<path d="${fit(poly(SHAPES.stem, true), { corner: 70 })}" fill="${GROUND}" ${S(1.5)}/>
<path d="${fit(poly(SHAPES.pons, false))}" fill="none" ${S(1, .8)}/>`;
const fig = `<svg width="900" height="720" viewBox="0 0 1030 820">${cortex}${stem}</svg>`;
fs.writeFileSync(new URL('step5.html', OUT), `<!doctype html><body style="margin:0;background:${GROUND}"><div style="position:absolute;left:30px;top:20px">${fig}</div></body>`);
