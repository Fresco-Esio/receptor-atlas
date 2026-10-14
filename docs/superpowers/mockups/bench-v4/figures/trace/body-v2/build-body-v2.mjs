// Builds ../../body-grays.js (BenchFigures.bodyGrays), the simplified body figure.
// Plate space (plate px): Gray1212 (back view, 218 x 400) sets the silhouette. The head and the outer edge of the arms and
// trunk follow the plate; the forearms and hands are placed by proportion below the elbow (the plate is cropped there).
// The organs are read from the plates and mapped into the figure: heart from Gray1218 (scale 0.25 of its rib cage);
// stomach, liver and colon from Gray1224 (umbilicus at (MID, 255), scale 0.23, the navel in Gray1220).
// Every drawn path goes through tools/fitcurve.mjs (fitPath). Figure units: X = (x - MID) * S, Y = (y - TOP) * S.
// node build-body-v2.mjs            -> ../../body-grays.js and check.json (for check.mjs)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fitPath } from '../../../../tools/fitcurve.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url)) + path.sep;
const OUT = path.resolve(DIR, '../../body-grays.js');

const MID = 105.5, TOP = 7, S = 3;

/* ---------- curves: a list of [x, y] or { p: [x, y], c: true } (a corner) ---------- */
const toPt = q => (Array.isArray(q) ? { p: q, c: false } : { p: q.p, c: !!q.c });

/* Catmull-Rom (Hermite) through the points, about one sample per unit; a corner takes its chord as its tangent */
function sampleCurve(list, closed, spacing = 1) {
  const P = list.map(toPt), n = P.length, out = [];
  const at = i => (closed ? P[((i % n) + n) % n] : P[Math.min(n - 1, Math.max(0, i))]);
  const segs = closed ? n : n - 1;
  for (let k = 0; k < segs; k++) {
    const A = at(k), B = at(k + 1), chord = [B.p[0] - A.p[0], B.p[1] - A.p[1]];
    const L = Math.hypot(chord[0], chord[1]), N = Math.max(2, Math.ceil(L / spacing));
    let m0, m1;
    if (A.c || (!closed && k === 0)) m0 = chord;
    else { const Q = at(k - 1); m0 = [(B.p[0] - Q.p[0]) / 2, (B.p[1] - Q.p[1]) / 2]; }
    if (B.c || (!closed && k === segs - 1)) m1 = chord;
    else { const Q = at(k + 2); m1 = [(Q.p[0] - A.p[0]) / 2, (Q.p[1] - A.p[1]) / 2]; }
    for (let j = 0; j < N; j++) {
      const t = j / N, t2 = t * t, t3 = t2 * t;
      const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
      out.push([h00 * A.p[0] + h10 * m0[0] + h01 * B.p[0] + h11 * m1[0], h00 * A.p[1] + h10 * m0[1] + h01 * B.p[1] + h11 * m1[1]]);
    }
  }
  if (!closed) out.push(P[n - 1].p.slice());
  return out;
}

/* a path string in figure units, refitted by the curve fitter (tools/fitcurve.mjs) as the fewest smooth cubics */
function fitted(list, closed, o) {
  const pts = sampleCurve(list, closed, 1).map(p => [(p[0] - MID) * S, (p[1] - TOP) * S]);
  let d = 'M' + pts[0][0].toFixed(2) + ' ' + pts[0][1].toFixed(2);
  for (let i = 1; i < pts.length; i++) d += ' L' + pts[i][0].toFixed(2) + ' ' + pts[i][1].toFixed(2);
  if (closed) d += 'Z';
  return fitPath(d, { sigma: o.sigma, error: o.error ?? 0.8, corner: 55, step: 1, precision: 1 }).d;
}
const centroid = pts => { const s = pts.reduce((a, p) => [a[0] + p[0], a[1] + p[1]], [0, 0]); return [s[0] / pts.length, s[1] / pts.length]; };

/* ---------- silhouette (plate px): the right half as (half-width, y), crown to the midline of the thigh cut ---------- */
const X = (h, y) => [MID + h, y];
const RIGHT = [
  [0, 7],
  [11.5, 8], [20.5, 12], [25.5, 16], [28.5, 20], [30.5, 26], [31.5, 32], [31.5, 38], [30.5, 44], [28.5, 50], [26.5, 56], [24.5, 62], [23, 67],
  [22, 72], [21.5, 80], [21.5, 92],
  /* shoulder and the outer arm to the elbow, the wrist and a closed hand */
  [24.5, 96], [33, 100], [45, 104], [56, 108], [66, 113], [74, 119], [82, 128], [87, 138], [89.5, 150], [90.5, 164], [91, 180],
  [91.5, 200], [92, 214], [90.5, 240], [87.5, 258], [85.5, 272], [85, 282], [87, 296], [85, 309], [80, 317], [74, 318], [68, 311],
  /* the inner arm and hand back up to the armpit, then the trunk down to the hip */
  [65.5, 300], [65, 290], [64.5, 280], [64, 262], [62, 240], [60, 216], [57.5, 206], [55.5, 186], [52.5, 174], [46.5, 186], [47.5, 200], [47, 216],
  [44.5, 232], [40.5, 246], [41, 258], [46, 272], [52, 286], [56, 300], [58, 314],
  { p: [59, 328], c: true },
  [40, 337], [20, 340], [0, 341]
];
function silhouette() {
  const right = RIGHT.map(q => (Array.isArray(q) ? X(q[0], q[1]) : { p: X(q.p[0], q.p[1]), c: q.c }));
  /* the left side is the right side mirrored, in reverse order; the crown and the midline cut point are not repeated */
  const left = right.slice(1, -1).reverse().map(q => (Array.isArray(q) ? [2 * MID - q[0], q[1]] : { p: [2 * MID - q.p[0], q.p[1]], c: q.c }));
  return [...right, ...left];
}

/* ---------- head: the skull line inside the head (a lit head takes its tint inside the outline) ---------- */
const HEAD = [[0, 12], [9, 13.5], [16, 17], [21, 22], [24.5, 29], [25.5, 37], [24.5, 45], [22, 53], [19, 60], [16, 65], [10.5, 69], [0, 71]];
function headLoop() {
  const r = HEAD.map(([h, y]) => X(h, y));
  const l = HEAD.slice(1, -1).reverse().map(([h, y]) => [MID - h, y]);
  return [...r, ...l];
}

/* ---------- organs: read from the plates' outlines, then mapped into the figure ---------- */
/* Gray1218 (rib cage, heart in red): heart outline in plate px, mapped at a quarter of its scale */
const T1218 = { mx: 205, my: 116, s: 0.25, tx: MID + 6, ty: 120 };
const HEART_PLATE = [[172, 120], [160, 132], [150, 150], [143, 175], [142, 195], [146, 220], [152, 250], [160, 280], [167, 300], [185, 309],
  [210, 313], [235, 315], [265, 318], [290, 320], [309, 322], [320, 305], [322, 280], [316, 240], [303, 200], [285, 165], [262, 135],
  [240, 120], [210, 116], [190, 116]];
/* Gray1224 (viscera): the umbilicus (285, 358.5) is the navel at (MID, 255); scale 0.23 */
const T1224 = { mx: 285, my: 358.5, s: 0.23, tx: MID, ty: 255 };
/* the liver and the stomach share their boundary: the same points along it, so the two lines coincide (not a double line) */
const SHARED = [[400, 150], [370, 190], [340, 232], [300, 246], [265, 255], [235, 280], [200, 290], [165, 308]];
const LIVER_PLATE = [[145, 107], [200, 101], [260, 108], [300, 124], [320, 128], [370, 128], [410, 136], ...SHARED,
  [130, 300], [116, 262], [114, 200], [116, 150], [127, 118]];
const STOMACH_PLATE = [[410, 137], [432, 150], [452, 200], [456, 250], [445, 295], [420, 325], [395, 334], [325, 345], [240, 345], [190, 330],
  ...SHARED.slice().reverse()];
const COLON_PLATE = [[176, 470], [150, 448], [134, 420], [130, 384], [138, 358], [158, 358], [196, 368], [252, 376], [320, 378],
  [392, 370], [432, 360], [448, 362], [450, 392], [446, 440]];
const map1218 = ([x, y]) => [T1218.tx + (x - T1218.mx) * T1218.s, T1218.ty + (y - T1218.my) * T1218.s];
const map1224 = ([x, y]) => [T1224.tx + (x - T1224.mx) * T1224.s, T1224.ty + (y - T1224.my) * T1224.s];
const HEART = HEART_PLATE.map(map1218);
const LIVER = LIVER_PLATE.map(map1224);
const STOMACH = STOMACH_PLATE.map(map1224);
const COLON = COLON_PLATE.map(map1224);

/* ---------- anchors (figure plate px: the organs at their centroids; the gut and metabolism at the open frame's interior) ---------- */
const ANCHOR = {
  head: [MID, 38],
  mouth: [MID, 61],
  heart: centroid(HEART),
  vessels: [MID + 12, 126],
  stomach: centroid(STOMACH),
  liver: centroid(LIVER),
  gut: [MID + 0.5, 272],
  pancreas: [MID + 6, 238],
  bladder: [MID, 326],
  metab: [MID + 0.5, 306]
};

/* ---------- emit ---------- */
const figPt = ([x, y]) => [(x - MID) * S, (y - TOP) * S];
const P = (d, order, extra = '', organFill = false) =>
  `<path pathLength="1" vector-effect="non-scaling-stroke" style="--draw-order:${order}${organFill ? ';fill:var(--fig-organ-fill,none)' : ''}"${extra} d="${d}"/>`;
const G = (id, organ, inner) =>
  `\n  <g class="region" id="${id}" data-organ="${organ}" style="stroke:var(--fig-organ-line,var(--fig-fine,currentColor));stroke-width:1px;fill:none">${inner}</g>`;

/* calm: a large smoothing radius and a loose fit (about half a plate px), so each outline is a few long cubics */
const dBody = fitted(silhouette(), true, { sigma: 8, error: 1.6 });
const dHead = fitted(headLoop(), true, { sigma: 6, error: 1.2 });
const dHeart = fitted(HEART, true, { sigma: 6, error: 1.3 });
/* the liver and stomach share an edge, so both take the same fit (a looser one would split the shared edge into two lines) */
const dLiver = fitted(LIVER, true, { sigma: 6, error: 0.9 });
const dStomach = fitted(STOMACH, true, { sigma: 6, error: 0.9 });
const dColon = fitted(COLON, false, { sigma: 6, error: 1.3 });

/* the stomach and liver are cut where the heart lies in front of them */
const behindHeart = `<clipPath id="body-behind-heart"><path clip-rule="evenodd" d="M-600 -80 H600 V1200 H-600 Z ${dHeart}"/></clipPath>`;
const insideBody = `<clipPath id="body-inside"><path d="${dBody}"/></clipPath>`;

const markup = '<g class="body-figure" style="stroke-linecap:round;stroke-linejoin:round">' +
  `<defs>${behindHeart}${insideBody}</defs>` +
  `\n  <g class="region contour" id="r-body" data-organ="body" style="stroke:var(--fig-line,currentColor);stroke-width:1.6px;fill:var(--fig-fill,none)">${P(dBody, 0)}</g>` +
  '\n  <g clip-path="url(#body-inside)">' +
  G('r-head', 'head', P(dHead, 1, '', true)) +
  G('r-heart', 'heart', P(dHeart, 2, '', true)) +
  G('r-stomach', 'stomach', P(dStomach, 3, ' clip-path="url(#body-behind-heart)"', true)) +
  G('r-liver', 'liver', P(dLiver, 4, ' clip-path="url(#body-behind-heart)"', true)) +
  G('r-gut', 'gut', P(dColon, 5)) +
  G('r-metab', 'metab', '') +
  '</g>\n</g>';

const A = {};
for (const k of Object.keys(ANCHOR)) A[k] = figPt(ANCHOR[k]).map(v => Math.round(v * 10) / 10);

/* label slots (the preview only): right = the person's left, left = the person's right, at each anchor's height */
const slot = (k, side) => ({ at: [side === 'right' ? 360 : -360, A[k][1]], side });
const labelSlots = {
  head: slot('head', 'right'),
  vessels: slot('vessels', 'right'),
  heart: slot('heart', 'right'),
  stomach: slot('stomach', 'right'),
  gut: slot('gut', 'right'),
  pancreas: { at: [360, 700], side: 'right' },
  mouth: slot('mouth', 'left'),
  liver: slot('liver', 'left'),
  metab: { at: [-360, 790], side: 'left' },
  bladder: slot('bladder', 'left')
};

const out = {
  viewBox: [-420, -20, 840, 1060],
  markup,
  anchors: A,
  routes: {},
  labelSlots,
  credit: "After Gray's Anatomy (1918), Figs. 1212, 1218, 1220, 1224, H. V. Carter. Public domain.",
  notes: 'Front view, one symmetric silhouette. The head and the outer edge of the arms and trunk follow the back plate (Fig. 1212); '
    + 'the forearms and the closed hands are placed by proportion (the plate is cropped there); the cut is at the upper thigh. '
    + 'Heart: Fig. 1218, outline at a quarter of its rib-cage scale. Stomach, liver and colon: outlines read from Fig. 1224 at the navel of Fig. 1220. '
    + 'Metabolism and mouth are anchors only. Lighting: each organ group takes its outline colour from --fig-organ-line; a closed outline takes its tint from --fig-organ-fill; open lines never fill.'
};

/* the shapes in plate px, for the overlay check (check.mjs maps them onto each source plate) */
fs.writeFileSync(DIR + 'check.json', JSON.stringify({
  body: sampleCurve(silhouette(), true, 1), head: sampleCurve(headLoop(), true, 1),
  heart: sampleCurve(HEART, true, 1), liver: sampleCurve(LIVER, true, 1), stomach: sampleCurve(STOMACH, true, 1),
  colon: sampleCurve(COLON, false, 1), anchors: ANCHOR
}));

fs.writeFileSync(OUT, "/* Body figure from Gray's Anatomy (1918), public domain. Generated by figures/trace/body-v2/build-body-v2.mjs. */\n" +
  '(function () {\n  window.BenchFigures = window.BenchFigures || {};\n  window.BenchFigures.bodyGrays = ' + JSON.stringify(out, null, 1) + ';\n})();\n');
console.log('wrote', OUT, 'anchors', Object.keys(A).length);
