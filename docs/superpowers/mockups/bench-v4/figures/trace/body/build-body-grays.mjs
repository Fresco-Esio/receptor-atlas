// Builds ../../body-grays.js (BenchFigures.bodyGrays) from Gray's Anatomy plates, and overlay configs for checking.
// Work space "sil": plate px of Gray1212 (back view). Midline MID; top of head at y = TOP.
// Figure units: X = (x - MID) * S, Y = (y - TOP) * S. Each source plate maps into sil by an affine T (below).
// node build-body-grays.mjs   -> ../../body-grays.js and overlay-<plate>.json for tools/view.html checks
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spline, corner } from './spl.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url)) + path.sep;
const OUT = path.resolve(DIR, '../../body-grays.js');
const nodesOf = n => JSON.parse(fs.readFileSync(DIR + n + '.json', 'utf8')).nodes;

const MID = 106.3, TOP = 7, CUT = 336, S = 3; // CUT: above the genitals (Fig. 1220 genital outline starts near sil 340)

/* ---- plate -> sil transforms (affine, uniform scale) ---------------------------------------------- */
const T = {
  b1212: {},                                                    // Gray1212, back view: sil is the plate
  v1224: { mx: 286, my: 359, s: 0.40, tx: MID, ty: 255 },       // Gray1224, viscera: umbilicus -> (MID, 255)
  r1220: { mx: 200, my: 336, s: 0.55, tx: MID, ty: 255 },       // Gray1220, regions: umbilicus -> (MID, 255)
  h1218: { mx: 203, my: 130, s: 0.32, tx: MID, ty: 104 },       // Gray1218, heart in rib cage: heart top -> 104 (on the chest, above the stomach)
};
const toSil = (t, [x, y]) => (t.s === undefined ? [x, y] : [t.tx + (x - t.mx) * t.s, t.ty + (y - t.my) * t.s]);
const toPlate = (t, [x, y]) => (t.s === undefined ? [x, y] : [t.mx + (x - t.tx) / t.s, t.my + (y - t.ty) / t.s]);
const fig = ([x, y]) => [(x - MID) * S, (y - TOP) * S];
const fromPlate = (t, pts) => pts.map(p => toSil(t, p));
const thin = (nodes, every) => nodes.filter((_, i) => i % every === 0);
const centroid = pts => { const s = pts.reduce((a, p) => [a[0] + p[0], a[1] + p[1]], [0, 0]); return [s[0] / pts.length, s[1] / pts.length]; };
/* organ and colon traces are read from thinned colour traces (plate px). Each is resampled every 2.5 px along its
   length and smoothed with a Gaussian of sigma px (wrapped when closed), so the outlines are continuous curves, as the brain's are */
function smoothTrace(pts, closed, sigma = 4) {
  const P = closed ? [...pts, pts[0]] : pts;
  const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const Ln = L[L.length - 1], N = Math.max(4, Math.round(Ln / 2.5)), M = closed ? N : N + 1, Q = [];
  let seg = 1;
  for (let k = 0; k < M; k++) {
    const s = Ln * k / N;
    while (seg < P.length - 1 && L[seg] < s) seg++;
    const f = (s - L[seg - 1]) / ((L[seg] - L[seg - 1]) || 1);
    Q.push([P[seg - 1][0] + (P[seg][0] - P[seg - 1][0]) * f, P[seg - 1][1] + (P[seg][1] - P[seg - 1][1]) * f]);
  }
  const ss = sigma / 2.5, r = Math.ceil(ss * 3), w = [];
  for (let j = -r; j <= r; j++) w.push(Math.exp(-j * j / (2 * ss * ss)));
  return Q.map((_, i) => {
    let x = 0, y = 0, sw = 0;
    for (let j = -r; j <= r; j++) {
      let k = i + j;
      if (closed) k = ((k % M) + M) % M; else if (k < 0 || k >= M) continue;
      const ww = w[j + r]; x += Q[k][0] * ww; y += Q[k][1] * ww; sw += ww;
    }
    return [x / sw, y / sw];
  });
}
const smoothClosed = pts => smoothTrace(pts, true, 4);
const smoothOpen = pts => smoothTrace(pts, false, 3);

/* ---- silhouette (back view, Gray1212) -------------------------------------------------------------- */
// Right half from the crown to the hip cut (sil px). The head and neck are the traced contour
// (tools/trace.html silhouette mode, post 2.5, sigma 2), ear removed. Shoulders, arms and trunk are
// hand-placed: the plate's arm outlines are open, so a flood trace cannot close them.
function silhouetteRight() {
  const sil = nodesOf('back1212-s5').outline;
  const head = [];
  for (let i = 2; i <= 13; i++) head.push(sil[i]);
  const earFree = [[139, 38], [138, 47], [136, 56], [133, 66], [130, 75], [129, 84]];
  const neck = [27, 28, 29, 30].map(i => sil[i]);
  const shoulderArm = [[134, 100], [143, 101.5], [152, 103.5], [162, 106.5], [172, 111], [181, 117], [188, 125], [192, 136],
    [194, 150], [195, 163], [196, 177], [196, 192], [196, 207], [197, 221], [199, 234], [202, 245], [205, 254], [206, 258],
    [202, 268], [196, 278], [191, 288], [188, 298], [186, 306],
    [183, 298], [183, 286], [182, 270], [181, 250], [180, 234], [179, 220], [178.5, 206], [177.5, 196], [176.5, 189], [175, 185]];
  // trunk: chest, waist (narrowest), hip; the hip cut is the last point of the right half
  const trunk = [[173, 195], [171, 210], [169, 228], [168, 245], [168, 258], [170, 275], [172, 290], [174, 302], [176, 316],
    [177, 326], [176, CUT]];
  return [[MID, 6.9], ...head, ...earFree, ...neck, ...shoulderArm, ...trunk];
}
// Mirror the right half about the midline into one closed loop. The hip cut dips to a shallow centre at the
// midline (above the genitals); its two ends are straight corners.
function silhouetteFull(R) {
  const Rk = R.map((p, i) => (i === R.length - 1 ? corner(p) : p));
  const Lp = R.slice(1).reverse().map(p => [2 * MID - p[0], p[1]]);
  Lp[0] = corner(Lp[0]);
  return [...Rk, [MID, CUT + 7], ...Lp];
}

/* ---- organs ---------------------------------------------------------------------------------------- */
// Colour traces (tools/trace.html colour mode) of the Gray1224 viscera and the silhouette of Gray1212 are
// read from the saved trace JSONs; the rest are hand-placed points read from the plates on zoomed overlays.
const org1 = nodesOf('org1224-o1'), org2 = nodesOf('org1224-o2');
const stomachP = smoothClosed(thin(org1.stomach, 2)), liverP = smoothClosed(thin(org1.liver, 2)), sigmoidP = smoothTrace(thin(org1.sigmoid, 2), true, 7);
const caecumP = smoothTrace(thin(org2.caecum, 2), true, 7), bowelP = smoothClosed(thin(org2.bowel, 3));
const heartRaw = [[232, 132], [246, 146], [262, 158], [276, 172], [289, 190], [300, 207], [309, 226], [316, 247], [321, 268],
  [323, 290], [318, 312], [306, 322], [290, 325], [272, 321], [254, 313], [240, 305], [226, 299], [212, 292], [200, 288],
  [186, 282], [172, 270], [158, 255], [147, 236], [142, 214], [144, 194], [154, 176], [170, 160], [186, 146], [206, 136], [220, 132]];
const heartP = smoothClosed(heartRaw);
// ascending aorta, arch over the pulmonary root, toward the innominate artery; the descending aorta lies behind
// the heart and is not drawn (restrained)
const aortaArchP = [[214, 134], [206, 112], [202, 92], [200, 72], [204, 60]];
const bladderP = [[256, 522], [266, 500], [288, 489], [318, 488], [343, 498], [358, 518], [360, 538], [342, 552], [312, 556],
  [282, 552], [262, 542]];
const pancreasP = [[232, 344], [262, 336], [300, 340], [340, 342], [378, 346], [384, 356], [360, 362], [318, 362], [276, 360], [240, 358]];
const colonAscP = smoothOpen([[176, 470], [150, 448], [134, 420], [130, 384], [138, 350], [158, 320]]);
const colonTransP = smoothOpen([[158, 334], [196, 344], [252, 349], [320, 352], [392, 344], [432, 332]]); // under the stomach band
const colonDescP = smoothOpen([[432, 322], [446, 330], [450, 360], [450, 400], [446, 440]]);
const bowelHintsP = [[[210, 400], [250, 392], [300, 398], [338, 412]], [[236, 438], [272, 430], [320, 436], [352, 452]],
  [[196, 430], [204, 452], [226, 468]]];
const transpyloricP = [[97, 276], [305, 276]], transtubercularP = [[87, 354], [317, 354]];

const sil = {};
sil.body = silhouetteFull(silhouetteRight());
sil.heart = fromPlate(T.h1218, heartP);
sil.aortaArch = fromPlate(T.h1218, aortaArchP);
sil.stomach = fromPlate(T.v1224, stomachP);
sil.liver = fromPlate(T.v1224, liverP);
sil.sigmoid = fromPlate(T.v1224, sigmoidP);
sil.caecum = fromPlate(T.v1224, caecumP);
sil.bowel = fromPlate(T.v1224, bowelP);
sil.bladder = fromPlate(T.v1224, smoothClosed(bladderP));
sil.pancreas = fromPlate(T.v1224, pancreasP);
sil.colonAsc = fromPlate(T.v1224, colonAscP);
sil.colonTrans = fromPlate(T.v1224, colonTransP);
sil.colonDesc = fromPlate(T.v1224, colonDescP);
sil.bowelHints = bowelHintsP.map(a => fromPlate(T.v1224, a));
sil.transpyloric = fromPlate(T.r1220, transpyloricP);
sil.transtubercular = fromPlate(T.r1220, transtubercularP);
sil.mouth = [[101, 58], [MID, 60], [112, 58]];
sil.cranium = (() => {
  const out = [];
  for (let k = 0; k < 12; k++) { const a = -Math.PI / 2 + k * 2 * Math.PI / 12; out.push([MID + 26 * Math.cos(a), 42 + 31 * Math.sin(a)]); }
  return out;
})();
sil.skin = [206, 258];

/* ---- anchors (sil px) -------------------------------------------------------------------------------- */
const anchorSil = {
  head: [MID, 40],
  mouth: [MID, 58],
  heart: centroid(sil.heart),
  vessels: fromPlate(T.h1218, [[236, 84]])[0],
  stomach: fromPlate(T.v1224, [[392, 214]])[0], // the upper body of the stomach, clear of the transpyloric plane
  gut: fromPlate(T.v1224, [[300, 430]])[0],
  liver: centroid(sil.liver),
  pancreas: fromPlate(T.v1224, [[352, 350]])[0],
  bladder: centroid(sil.bladder),
  metab: [MID + 1, 260.3],   // fig (3, 760): between the transverse colon arc (fig y 735) and the small-bowel loops (fig y 787)
  skin: sil.skin,
};

/* ---- emit -------------------------------------------------------------------------------------------- */
const figPts = pts => pts.map(p => (p.corner ? { p: fig(p.p), corner: true } : fig(p)));
const closedD = pts => spline(figPts(pts), true);
const openD = pts => spline(figPts(pts), false);
// organFill: a closed organ outline takes its tint from --fig-organ-fill (inherited from the organ group); open lines never fill
const P = (d, order, extra = '', organFill = false) => `<path pathLength="1" vector-effect="non-scaling-stroke" style="--draw-order:${order}${organFill ? ';fill:var(--fig-organ-fill,none)' : ''}"${extra} d="${d}"/>`;
const G = (id, organ, order, inner, attrs = '') => `\n  <g class="region" id="${id}" data-organ="${organ}"${attrs} style="stroke:var(--fig-organ-line,var(--fig-fine,currentColor));stroke-width:1px;fill:none">${inner}</g>`;
// The heart lies in front of the diaphragm: the liver and stomach are clipped to the area outside the heart.
const behindHeart = `<clipPath id="body-behind-heart"><path clip-rule="evenodd" d="M-600 -80 H600 V1200 H-600 Z ${closedD(sil.heart)}"/></clipPath>`;

const insideBody = `<clipPath id="body-inside"><path d="${closedD(sil.body)}"/></clipPath>`;

const markup = '<g class="body-figure" style="stroke-linecap:round;stroke-linejoin:round">' +
  `<defs>${behindHeart}${insideBody}</defs>` +
  `\n  <g class="region contour" id="r-body" data-organ="body" style="stroke:var(--fig-line,currentColor);stroke-width:1.6px;fill:var(--fig-fill,none)">${P(closedD(sil.body), 0)}</g>` +
  '\n  <g clip-path="url(#body-inside)">' +
  G('r-head', 'head', 1, P(closedD(sil.cranium), 1, '', true)) +
  G('r-heart', 'heart', 4, P(closedD(sil.heart), 4, '', true)) +
  G('r-stomach', 'stomach', 5, P(closedD(sil.stomach), 5, '', true), ' clip-path="url(#body-behind-heart)"') +
  G('r-liver', 'liver', 6, P(closedD(sil.liver), 6, '', true), ' clip-path="url(#body-behind-heart)"') +
  G('r-gut', 'gut', 7, sil.bowelHints.map(a => P(openD(a), 7)).join('') +
    P(openD(sil.colonAsc), 7) + P(openD(sil.colonTrans), 7) + P(openD(sil.colonDesc), 7) +
    P(closedD(sil.caecum), 7, '', true) + P(closedD(sil.sigmoid), 7, '', true)) +
  G('r-bladder', 'bladder', 8, P(closedD(sil.bladder), 8, '', true)) +
  /* the pancreas outline (a dashed grey line under numeral 3) and the aortic arch (a stray stroke that ended in the neck) are dropped */
  G('r-metab', 'metab', 10, '') +   /* no metabolism planes: the two straight rules read as ruling, not organs */
  '</g>\n</g>';

const routes = {
  colon: openD(sil.colonAsc) + ' ' + openD(sil.colonTrans) + ' ' + openD(sil.colonDesc),
};

const A = {};
for (const k of Object.keys(anchorSil)) A[k] = fig(anchorSil[k]).map(v => Math.round(v * 10) / 10);
// Label slots: right = the person's left (viewer's right), left = the person's right. Each slot sits outside the
// silhouette at the anchor's height, except the centre organs, whose labels are spread down the left margin.
const slots = {
  head: { at: [360, A.head[1]], side: 'right' },
  vessels: { at: [360, A.vessels[1]], side: 'right' },
  heart: { at: [360, A.heart[1]], side: 'right' },
  stomach: { at: [360, A.stomach[1]], side: 'right' },
  skin: { at: [360, A.skin[1]], side: 'right' },
  gut: { at: [360, A.gut[1]], side: 'right' },
  mouth: { at: [-360, A.mouth[1]], side: 'left' },
  liver: { at: [-360, A.liver[1]], side: 'left' },
  pancreas: { at: [360, 700], side: 'right' },
  metab: { at: [-360, 790], side: 'left' },
  bladder: { at: [-360, A.bladder[1]], side: 'left' },
};

const out = {
  viewBox: [-420, -20, 840, 1060],
  markup,
  anchors: A,
  routes,
  labelSlots: slots,
  credit: "After Gray's Anatomy (1918), Figs. 1212, 1218, 1220, 1224, H. V. Carter. Public domain.",
  notes: 'Front view. Silhouette: the back plate (Fig. 1212), head and neck traced, arms and trunk hand-placed, ' +
    'mirrored about the midline. Heart and aortic arch: Fig. 1218. Stomach, liver, colon, caecum, sigmoid and small bowel: ' +
    'Fig. 1224 colour traces and hand-placed colon frame. Bladder: Fig. 1224, smoothed. The pancreas outline and the aortic arch are dropped. ' +
    'landmarks. Metabolism: an anchor only (the transpyloric and transtubercular planes were dropped: straight rules across the torso). Cut above the genitals. '
    + 'Lighting: each organ group takes its outline colour from --fig-organ-line; its closed outlines take the tint from --fig-organ-fill, and open lines never fill. '
    + 'Eyes and mouth omitted.',
};
fs.writeFileSync(OUT, "/* Body figure from Gray's Anatomy (1918), public domain. Generated by figures/trace/body/build-body-grays.mjs. */\n" +
  '(function () {\n  window.BenchFigures = window.BenchFigures || {};\n  window.BenchFigures.bodyGrays = ' + JSON.stringify(out, null, 1) + ';\n})();\n');

/* overlays: every shape mapped back into each source plate, for checking the fit by eye */
const plates = {
  g1212: { t: T.b1212, src: '../source-grays/Gray1212.png', size: [218, 400] },
  g1224: { t: T.v1224, src: '../source-grays/Gray1224upright.png', size: [553, 650] },
  g1220: { t: T.r1220, src: '../source-grays/Gray1220.png', size: [434, 550] },
  g1218: { t: T.h1218, src: '../source-grays/Gray1218.png', size: [409, 500] },
};
const shapes = [['contour', sil.body, true], ['head', sil.cranium, true], ['heart', sil.heart, true], ['aortaArch', sil.aortaArch, false],
  ['stomach', sil.stomach, true], ['liver', sil.liver, true], ['sigmoid', sil.sigmoid, true],
  ['caecum', sil.caecum, true], ['bowel', sil.bowel, true], ['bladder', sil.bladder, true], ['pancreas', sil.pancreas, true],
  ['colonAsc', sil.colonAsc, false], ['colonTrans', sil.colonTrans, false], ['colonDesc', sil.colonDesc, false],
  ['transpyloric', sil.transpyloric, false], ['transtubercular', sil.transtubercular, false]];
const colour = id => ({ contour: '#ff3b9a', heart: '#c00', pancreas: '#0a7', aortaArch: '#e80' }[id] || '#2a6fd6');
for (const [name, p] of Object.entries(plates)) {
  const layers = shapes.map(([id, pts, closed]) => {
    const pp = pts.map(q => toPlate(p.t, q.corner ? q.p : q));
    const d = 'M' + pp.map(q => q[0].toFixed(2) + ' ' + q[1].toFixed(2)).join(' L') + (closed ? ' Z' : '');
    return { d, stroke: colour(id), w: 1.1 };
  });
  layers.push({ pts: Object.entries(anchorSil).map(([k, q]) => { const r = toPlate(p.t, q); return [r[0], r[1], k]; }), stroke: '#000', r: 1.4, label: true });
  fs.writeFileSync(DIR + `overlay-${name}.json`, JSON.stringify({ src: p.src, scale: 3, crop: [0, 0, p.size[0], p.size[1]], grid: 10, layers }));
}
console.log('built', OUT, 'anchors', Object.keys(A).length, 'body nodes', sil.body.length);
