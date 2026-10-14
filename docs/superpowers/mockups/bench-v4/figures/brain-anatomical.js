/* brainAnatomical: a medial sagittal section of the human brain, facing LEFT (frontal pole at the left).

   Conventions
   - Scale: about 2.8 units per mm. The frontal pole (x 62) to the occipital pole (x 556) spans about 170 mm.
     The vertex sits at y 52 and the cut spinal stub ends at y 488.
   - Solid (mid-sagittal, medial cut surface): cerebral outline, corpus callosum (genu anterior, splenium posterior),
     thalamus, hypothalamus, midbrain-pons-medulla, cerebellar vermis with a folia hint.
   - Brainstem axis: it descends backward along the clivus. The midbrain is the anterior-most top part, the pons
     bulges forward, and the medulla recedes toward the foramen magnum with the spinal cord leaving at the bottom.
   - Projected (dashed, fine): dorsal striatum (caudate head and putamen), nucleus accumbens and the amygdala.
     These lie off the midline, so they are drawn as outlines seen through the section.
   - Nuclei sit at their midline-projected position. lc is at the dorsal pons beside the fourth ventricle, sn and
     vta are in the midbrain (vta medial and posterior to sn), raphe is a midline dash, and tmn is in the posterior
     hypothalamus just above the mammillary region.

   Stroke families (all vector-effect non-scaling-stroke, round caps and joins)
   - contour: primary weight 1.6 (outer silhouette, brainstem, cerebellum)
   - fine:    interior weight 0.9 at 72 percent opacity (sulci, callosum, thalamus, hypothalamus, folia, nuclei)
   - projected: fine weight, dashed (off-midline structures)

   Colour is supplied by the page through --fig-line, --fig-fine, --fig-fine-opacity and --fig-fill.
   Each structure carries class "region" and an id "r-<name>"; every stroke has pathLength="1" and a --draw-order.
   The page should draw the routes itself from the routes dictionary; they are not part of the markup. */
(function () {
  'use strict';
  window.BenchFigures = window.BenchFigures || {};

  const r = n => Math.round(n * 10) / 10;

  /* Catmull-Rom through points, converted to cubic beziers. Closed or open. Smooth everywhere (C1). */
  function curveSegs(pts, closed) {
    const n = pts.length;
    const at = i => closed ? pts[(i + n) % n] : pts[Math.min(n - 1, Math.max(0, i))];
    let d = '';
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${r(c1[0])} ${r(c1[1])} ${r(c2[0])} ${r(c2[1])} ${r(p2[0])} ${r(p2[1])}`;
    }
    return d;
  }
  const spline = (pts, closed) =>
    `M${r(pts[0][0])} ${r(pts[0][1])}` + curveSegs(pts, closed) + (closed ? ' Z' : '');

  /* points on an ellipse between two parameter angles (screen coordinates, y down) */
  function ellipseArc(cx, cy, rx, ry, a0, a1, n) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + (a1 - a0) * i / n;
      out.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
    }
    return out;
  }

  const LINE = 'stroke:var(--fig-line,currentColor)';
  const FINE = 'stroke:var(--fig-fine,currentColor);stroke-opacity:var(--fig-fine-opacity,.72)';
  const FILL = 'fill:var(--fig-fill,none)';
  const DASH = 'stroke-dasharray:.016 .024';

  /* one element: kind selects its stroke family */
  function el(shape, id, cls, order, kind, attrs) {
    const style = kind === 'contour' ? `fill:none;${LINE}`
      : kind === 'fill' ? `${FILL};stroke:none`
      : kind === 'region' ? `${FILL};${FINE}`
      : kind === 'open' ? `fill:none;${FINE}`
      : kind === 'projected' ? `fill:none;${FINE};${DASH}`
      : kind === 'projected-fill' ? `${FILL};${FINE};${DASH}`
      : `fill:none;${FINE}`;
    return `<${shape} class="${cls}" id="${id}" pathLength="1" style="--draw-order:${order};${style}" ${attrs}/>`;
  }
  const path = (id, cls, order, kind, d) => el('path', id, cls, order, kind, `d="${d}"`);
  const ell = (id, cls, order, kind, cx, cy, rx, ry) => el('ellipse', id, cls, order, kind, `cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"`);

  /* ---------- the outer silhouette: cerebral hemisphere ----------
     top: two quarter ellipses meeting at the vertex (318, 52); occipital pole at (556, 262);
     tentorial base and frontal base joined with tangent-continuous beziers. */
  const CEREBRUM = { cx: 318, cy: 236, rx: 256, ry: 184 };     /* frontal-top quarter ellipse */
  const CORTEX = 'M62 236 C62 134.4 176.6 52 318 52 C449.5 52 556 146 556 262 C556 297.4 530.9 326 500 326 '
    + 'C440 326 380 316 330 316 C252 324 176 310 120 298 C92 298 62 272 62 236 Z';

  /* brainstem: one open silhouette from the midbrain base down past the medulla to the cut spinal stub.
     Front edge: midbrain front, the pontine bulge, then the medulla receding back. Back edge: fourth ventricle
     floor, the medulla. The stub is a short closing edge at the bottom. */
  const BS_FRONT = [[272, 318], [266, 338], [256, 358], [238, 374], [218, 392], [210, 412], [222, 430],
    [248, 444], [262, 462], [274, 486], [282, 498]];
  const BS_BACK = [[316, 498], [320, 476], [324, 452], [332, 428], [336, 404], [342, 380], [346, 352], [340, 317]];
  /* the cut spinal stub closes with a rounded cap rather than a flat edge */
  const BRAINSTEM = `M${BS_FRONT[0][0]} ${BS_FRONT[0][1]}` + curveSegs(BS_FRONT, false)
    + ' C290 508 308 508 316 498' + curveSegs(BS_BACK, false);

  /* the pontomesencephalic junction, a fine line across the brainstem front */
  const JUNCTION = 'M250 364 C278 374 312 374 346 364';

  /* fine sulci: central (reaches the vertex notch), cingulate (interior), parieto-occipital (reaches the
     superior margin), calcarine (interior, runs back to the occipital pole) */
  const SULCI = [
    ['s-central', 'M304 52.3 C300 86 292 118 282 144'],
    ['s-cingulate', 'M170 186 C186 152 236 140 300 146 C340 150 368 162 388 180'],
    ['s-pos', 'M446 85 C438 122 452 166 438 210 C434 224 432 236 432 246'],
    ['s-calcarine', 'M432 246 C458 252 494 264 520 284'],
  ];

  /* cerebellum: the vermis in the mid-sagittal plane, drawn as a true ellipse behind the fourth ventricle */
  const CBL = { cx: 452, cy: 390, rx: 74, ry: 56 };
  /* folia: concentric elliptical arcs inset from the cerebellar surface, top half only */
  const FOLIA = [16, 34].map(k => spline(
    ellipseArc(CBL.cx, CBL.cy, CBL.rx - k, CBL.ry - k, Math.PI * 1.1, Math.PI * 1.9, 10), false));

  /* interior, mid-sagittal */
  const CALLOSUM = [[196, 226], [206, 200], [250, 188], [306, 184], [356, 188], [392, 198], [414, 212],
    [426, 234], [420, 254], [400, 260], [372, 242], [330, 212], [290, 204], [248, 208], [216, 216], [202, 222]];
  const THALAMUS = [[274, 250], [290, 234], [330, 228], [366, 234], [384, 252], [376, 268], [346, 276],
    [304, 274], [282, 266]];
  const HYPOTHALAMUS = [[226, 280], [246, 268], [270, 270], [288, 282], [288, 300], [266, 310], [240, 304],
    [226, 292]];
  const CHIASM = 'M206 318 C216 326 232 326 240 318';

  /* prefrontal cortex: a fill along the frontal lobe in front of a boundary that runs from the superior margin
     to the frontal base. The fill follows the exact outline ellipse, so nothing spills outside the silhouette. */
  const TOP_PT = [206, 70.5];                                        /* on the frontal-top ellipse */
  const PFC_ARC = ellipseArc(CEREBRUM.cx, CEREBRUM.cy, CEREBRUM.rx, CEREBRUM.ry, Math.PI, 2 * Math.PI - Math.acos(-0.4375), 8);
  const PFC_FILL = `M${TOP_PT[0]} ${TOP_PT[1]} C190 120 178 180 176 236 C175 264 173 288 172 308 L120 298 `
    + 'C92 298 62 272 62 236' + curveSegs(PFC_ARC, false) + ' Z';
  const PFC_EDGE = `M${TOP_PT[0]} ${TOP_PT[1]} C190 120 178 180 176 236 C175 264 173 288 172 308`;

  /* projected (off-midline) structures, dashed */
  const STRIATUM = [[196, 236], [216, 236], [226, 252], [228, 274], [218, 290], [200, 292], [188, 278], [186, 256]];
  const ACCUMBENS = [[154, 276], [166, 270], [180, 276], [180, 290], [166, 296], [154, 290]];
  const AMYGDALA = [[178, 334], [192, 322], [214, 324], [222, 338], [212, 352], [192, 352], [180, 344]];

  /* nuclei: small marks at the projected position */
  const NUCLEI = {
    lc: { x: 326, y: 388, rx: 5, ry: 6 },
    sn: { x: 280, y: 354, rx: 6, ry: 8 },
    vta: { x: 312, y: 346, rx: 5, ry: 5 },
    tmn: { x: 280, y: 298, rx: 4, ry: 4 },
  };
  const RAPHE = 'M286 402 L286 424';

  function markup() {
    const parts = [];
    let o = 0;
    parts.push('<g class="fig-brain" fill="none" stroke-linecap="round" stroke-linejoin="round">');
    parts.push(path('r-cortex', 'region contour', o++, 'contour', CORTEX));
    parts.push(path('r-brainstem', 'region contour', o++, 'contour', BRAINSTEM));
    parts.push(path('e-junction', 'region', o++, 'open', JUNCTION));
    parts.push(ell('r-cerebellum', 'region contour', o, 'contour', CBL.cx, CBL.cy, CBL.rx, CBL.ry));
    FOLIA.forEach((d, i) => parts.push(path(`f-folia-${i}`, 'region fine', o, 'open', d)));
    o++;
    parts.push(path('r-cc', 'region', o++, 'region', spline(CALLOSUM, true)));
    parts.push(path('r-thal', 'region', o++, 'region', spline(THALAMUS, true)));
    parts.push(path('r-hyp', 'region', o++, 'region', spline(HYPOTHALAMUS, true)));
    parts.push(path('r-chiasm', 'region', o++, 'open', CHIASM));
    parts.push(path('r-pfc', 'region', o, 'fill', PFC_FILL));
    parts.push(path('e-pfc', 'region', o++, 'open', PFC_EDGE));
    SULCI.forEach(([id, d]) => parts.push(path(id, 'region sulcus', o, 'open', d)));
    o++;
    parts.push(path('r-str', 'region projected', o, 'projected-fill', spline(STRIATUM, true)));
    parts.push(path('r-nac', 'region projected', o, 'projected-fill', spline(ACCUMBENS, true)));
    parts.push(path('r-amy', 'region projected', o++, 'projected-fill', spline(AMYGDALA, true)));
    for (const [name, n] of Object.entries(NUCLEI)) {
      parts.push(ell(`r-${name}`, 'region nucleus', o, 'region', n.x, n.y, n.rx, n.ry));
    }
    parts.push(path('r-raphe', 'region nucleus', o++, 'open', RAPHE));
    parts.push('</g>');
    return parts.join('\n');
  }

  /* routes are drawn by the page; they are not part of the markup */
  const ROUTES = {
    'lc-pfc': 'M326 388 C352 352 352 300 330 266 C304 230 236 208 176 212 C152 214 134 206 118 196',
    'sn-str': 'M280 354 C272 326 262 300 246 284 C232 272 216 266 206 262',
    'vta-nac': 'M312 346 C306 322 292 304 276 296 C252 284 224 290 190 288 C180 287 170 285 164 283',
    'raphe-amy': 'M286 413 C280 392 276 372 264 356 C252 346 230 344 214 340 C210 339 204 339 200 338',
    'tmn-pfc': 'M280 298 C266 260 240 226 212 208 C186 196 150 190 118 196',
  };

  /* anchors: the points the bench points at */
  const ANCHORS = {
    pfc: [118, 196], str: [206, 262], nac: [164, 283], hyp: [252, 288], amy: [200, 338],
    lc: [326, 388], sn: [280, 354], vta: [312, 346], raphe: [286, 413], tmn: [280, 298],
  };

  /* label slots: just outside the silhouette, in two clean columns (left: forebrain, right: brainstem and posterior) */
  const LABEL_SLOTS = {
    pfc: { at: [40, 196], side: 'left' },
    str: { at: [40, 258], side: 'left' },
    nac: { at: [40, 300], side: 'left' },
    hyp: { at: [40, 326], side: 'left' },
    amy: { at: [40, 356], side: 'left' },
    tmn: { at: [586, 292], side: 'right' },
    sn: { at: [586, 350], side: 'right' },
    vta: { at: [586, 384], side: 'right' },
    lc: { at: [586, 420], side: 'right' },
    raphe: { at: [586, 456], side: 'right' },
  };

  window.BenchFigures.brainAnatomical = {
    viewBox: [0, 24, 620, 488],
    markup: markup(),
    anchors: ANCHORS,
    routes: ROUTES,
    labelSlots: LABEL_SLOTS,
    notes: 'Medial sagittal section, frontal pole left. Solid mid-sagittal structures, projected (dashed) striatum, nucleus accumbens and amygdala. '
      + 'Brainstem descends backward along the clivus. Colour by CSS variables --fig-line, --fig-fine, --fig-fine-opacity, --fig-fill; default currentColor. '
      + 'Draw-on: every stroke has pathLength 1 and --draw-order; projected elements carry class "projected" and a dash pattern, so skip them or override stroke-dasharray when drawing on.',
  };
})();
