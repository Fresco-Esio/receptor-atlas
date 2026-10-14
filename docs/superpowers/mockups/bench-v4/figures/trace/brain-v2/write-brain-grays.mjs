// Write the brainGrays component file from the build output.
// usage: node write.mjs elements.json out.js
import fs from 'node:fs';
const [, , inFile, outFile] = process.argv;
const B = JSON.parse(fs.readFileSync(inFile, 'utf8'));
const E = B.E, routeD = B.routeD, anchors = B.anchors, labelSlots = B.labelSlots;

// draw order: layers from the back forward
const LAYER = { section: 0, contour: 1, region: 2, sulcus: 3, heavy: 4, open: 5, occluder: 8, arbor: 9, projected: 10, nucleus: 11 };
const ORDER = { 'r-section': 0, 'r-cortex': 1, 'r-pfc': 2 };
let next = 3;
const ordered = [];
for (const e of E) {
  if (e.id in ORDER) { ordered.push({ ...e, order: ORDER[e.id] }); continue; }
  ordered.push({ ...e, order: null });
}
// assign orders: sulci and heavy fills first, then interior, then brainstem and cerebellum on top, then projected and nuclei
const group = e => e.kind === 'zone' ? null : e.kind === 'sulcus' ? 'a' : e.kind === 'heavy' ? 'b' : e.kind === 'open' || e.kind === 'region' && !e.id.startsWith('o-') && !e.id.startsWith('r-4v') ? 'c'
  : e.kind === 'occluder' || e.kind === 'inline' || e.kind === 'arbor' || e.id === 'r-4v' ? 'd' : e.kind === 'projected' ? 'e' : e.kind === 'nucleus' ? 'f' : null;
const groups = { a: [], b: [], c: [], d: [], e: [], f: [] };
for (const e of ordered) if (e.order === null) { const g = group(e); if (g) groups[g].push(e); }
let ord = 3;
for (const g of ['a', 'b', 'c', 'd', 'e', 'f']) for (const e of groups[g]) e.order = ord++;
const drawable = ordered.filter(e => e.order !== null).sort((a, b) => a.order - b.order);

const style = {
  contour: 'fill:none;stroke:var(--fig-line,currentColor);stroke-width:var(--fig-w-line,1.6px)',
  section: 'fill:var(--fig-fill,none);stroke:none',
  region: 'fill:var(--fig-fill,none);stroke:var(--fig-fine,currentColor);stroke-opacity:var(--fig-fine-opacity,.8);stroke-width:var(--fig-w-fine,1px)',
  sulcus: 'fill:none;stroke:var(--fig-fine,currentColor);stroke-opacity:var(--fig-fine-opacity,.8);stroke-width:var(--fig-w-fine,1px)',
  heavy: 'fill:var(--fig-fine,currentColor);fill-opacity:var(--fig-fine-opacity,.8);stroke:none',
  open: 'fill:none;stroke:var(--fig-fine,currentColor);stroke-opacity:var(--fig-fine-opacity,.8);stroke-width:var(--fig-w-fine,1px)',
  occluder: 'fill:var(--fig-ground,var(--ground));stroke:var(--fig-line,currentColor);stroke-width:var(--fig-w-line,1.6px)',
  arbor: 'fill:none;stroke:var(--fig-fine,currentColor);stroke-opacity:var(--fig-fine-opacity,.8);stroke-width:var(--fig-w-fine,1px)',
  projected: 'fill:var(--fig-fill,none);stroke:var(--fig-fine,currentColor);stroke-opacity:.6;stroke-dasharray:3 3;stroke-width:var(--fig-w-fine,1px)',
  nucleus: 'fill:none;stroke:var(--fig-line,currentColor);stroke-width:var(--fig-w-line,1.6px)',
  zone: 'fill:var(--fig-fill,none);stroke:none',
  inline: 'fill:none;stroke:var(--fig-fine,currentColor);stroke-opacity:var(--fig-fine-opacity,.8);stroke-width:var(--fig-w-fine,1px)',
};
const cls = e => e.cls;
const kindOf = e => e.kind;
const R = e => e.id === 'r-pfc' ? ' clip-path="url(#fig-brain-clip)"' : '';

const rows = drawable.map(e => ({ id: e.id, cls: cls(e), kind: kindOf(e), order: e.order, d: e.d, clip: e.id === 'r-pfc' }));
const silD = E.find(e => e.id === 'r-section').d;

const js = `/* brainGrays, v2: a medial sagittal section of the human brain, frontal pole left (Gray's Anatomy, Fig. 720).

   Built by figures/trace/brain-v2/build-brain-grays.mjs (provenance; the file itself is plain data).
   Cortex and sulci: Gray's Fig. 727 (medial surface, public domain, H. V. Carter's plate), mirrored to frontal left and
   registered to Fig. 720 by an affine fitted from landmarks (frontal and occipital poles, vertex, temporal pole) and then
   refined by iterative closest point to the Fig. 720 cerebral silhouette (mean distance 3.0 plate px). Its heavy sulci are
   kept as tapered fills; its thin sulci are curve-fitted strokes. Its interior arcs were checked against Fig. 720 and sit
   8 to 25 plate px off the callosum and thalamus, so the interior is taken from Fig. 720 itself.
   Brainstem, cerebellum, interior: traced from Fig. 720 at plate px (600 x 526), then curve-fitted (calm, error about 0.5 px).
   Geometry is in plate pixels, so the figure and the plate share one coordinate system.

   Structures
   - section (fill), contour: the cerebral silhouette, one closed outline.
   - region sulcus: thin strokes; heavy: tapered fills (themeable with --fig-fine).
   - region: callosum, septum, fornix (open), third ventricle, thalamus, hypothalamus, chiasm, mammillary body, prefrontal zone (fill only, clipped to the silhouette).
   - occluder: the brainstem (midbrain, pons, medulla as one silhouette) and the cerebellum, with a ground-coloured fill (var(--fig-ground, var(--ground))) so the cortex behind them is hidden; inline: the pons edges inside the brainstem.
   - arbor: four branch centre-lines of the cerebellar white core (open); r-4v: the fourth ventricle.
   - projected (dashed): dorsal striatum (caudate head), nucleus accumbens, amygdala. They lie off the midline.
   - nucleus: source marks at lc, sn, vta, raphe, tmn.

   Colourless: every stroke and fill reads --fig-line, --fig-fine, --fig-fine-opacity, --fig-fill, --fig-ground.
   Every stroke has vector-effect non-scaling-stroke, round caps and joins, pathLength 1 and --draw-order.
   Ids and classes: "region" on every structure, "contour", "sulcus", "heavy", "occluder", "arbor", "open", "projected", "nucleus".
   Routes, anchors and label slots are data; the page draws routes and numerals. */
(function () {
  'use strict';
  window.BenchFigures = window.BenchFigures || {};

  /* the figure's drawn elements in draw order: [id, class, kind, order, clip, d] */
  const ELEMENTS = [
${rows.map(r => `    [${JSON.stringify(r.id)}, ${JSON.stringify(r.cls)}, ${JSON.stringify(r.kind)}, ${r.order}, ${r.clip ? 1 : 0}, ${JSON.stringify(r.d)}]`).join(',\n')}
  ];
  const SILHOUETTE = ${JSON.stringify(silD)};

  const ROUTES = ${JSON.stringify(Object.fromEntries(Object.entries(routeD)))};
  const ANCHORS = ${JSON.stringify(anchors)};
  /* label slots: at = the label's anchor point in plate px; side 'right' puts the label's left edge at 'at', 'left' its right edge.
     hover = where the same name shows when the source is hovered (a second clear spot). Each spot is checked against every
     drawn stroke (outline, sulcus, route) at 1920 px, with a 3.5 px margin. */
  const LABEL_SLOTS = ${JSON.stringify(labelSlots)};

  const STYLE = {
    contour: 'fill:none;stroke:var(--fig-line,currentColor);stroke-width:var(--fig-w-line,1.6px)',
    section: 'fill:var(--fig-fill,none);stroke:none',
    region: 'fill:var(--fig-fill,none);stroke:var(--fig-fine,currentColor);stroke-opacity:var(--fig-fine-opacity,.8);stroke-width:var(--fig-w-fine,1px)',
    sulcus: 'fill:none;stroke:var(--fig-fine,currentColor);stroke-opacity:var(--fig-fine-opacity,.8);stroke-width:var(--fig-w-fine,1px)',
    heavy: 'fill:var(--fig-fine,currentColor);fill-opacity:var(--fig-fine-opacity,.8);stroke:none',
    open: 'fill:none;stroke:var(--fig-fine,currentColor);stroke-opacity:var(--fig-fine-opacity,.8);stroke-width:var(--fig-w-fine,1px)',
    occluder: 'fill:var(--fig-ground,var(--ground));stroke:var(--fig-line,currentColor);stroke-width:var(--fig-w-line,1.6px)',
    arbor: 'fill:none;stroke:var(--fig-fine,currentColor);stroke-opacity:var(--fig-fine-opacity,.8);stroke-width:var(--fig-w-fine,1px)',
    projected: 'fill:var(--fig-fill,none);stroke:var(--fig-fine,currentColor);stroke-opacity:.6;stroke-dasharray:3 3;stroke-width:var(--fig-w-fine,1px)',
    nucleus: 'fill:none;stroke:var(--fig-line,currentColor);stroke-width:var(--fig-w-line,1.6px)',
    zone: 'fill:var(--fig-fill,none);stroke:none',
    inline: 'fill:none;stroke:var(--fig-fine,currentColor);stroke-opacity:var(--fig-fine-opacity,.8);stroke-width:var(--fig-w-fine,1px)',
  };

  function markup() {
    const parts = [];
    parts.push('<g class="fig-brain" fill="none" stroke-linecap="round" stroke-linejoin="round">');
    parts.push('<defs><clipPath id="fig-brain-clip"><path d="' + SILHOUETTE + '"/></clipPath></defs>');
    for (const [id, cls, kind, order, clip, d] of ELEMENTS) {
      const extra = clip ? ' clip-path="url(#fig-brain-clip)"' : '';
      parts.push('<path class="' + cls + '" id="' + id + '" pathLength="1" vector-effect="non-scaling-stroke" style="--draw-order:' + order + ';' + STYLE[kind] + '" d="' + d + '"' + extra + '/>');
    }
    parts.push('</g>');
    return parts.join('\\n');
  }

  window.BenchFigures.brainGrays = {
    viewBox: [2, 54, 590, 430],
    markup: markup(),
    anchors: ANCHORS,
    routes: ROUTES,
    labelSlots: LABEL_SLOTS,
    credit: "After Gray's Anatomy (1918), Figs. 720 and 727, H. V. Carter. Public domain.",
    notes: 'Median sagittal section, frontal pole left. Cortex and sulci from Fig. 727 (mirrored, registered to Fig. 720); '
      + 'brainstem, cerebellum and interior traced from Fig. 720 at plate px (600 x 526). '
      + 'Projected (dashed): dorsal striatum (caudate head), nucleus accumbens, amygdala. '
      + 'Colour by CSS variables --fig-line, --fig-fine, --fig-fine-opacity, --fig-fill, --fig-ground (default currentColor). '
      + 'Every stroke has pathLength 1 and --draw-order. Projected elements carry class "projected".',
  };
})();
`;
fs.writeFileSync(outFile, js);
console.log('wrote', outFile, js.length, 'bytes, elements', rows.length);
