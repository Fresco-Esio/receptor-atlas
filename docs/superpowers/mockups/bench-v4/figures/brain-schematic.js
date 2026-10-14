/* brainSchematic: a midsagittal circuit plate of the brain, built from geometry.

   Conventions
   - Midsagittal section, viewed from the left: frontal pole LEFT, occipital pole RIGHT.
   - The AC-PC plane is horizontal (construction, faint, y 256). The cerebral base sits
     near y 300 at the front; the brainstem tilts down and backward to a cut at y 474.
   - The dorsal convexity is two quarter-ellipses (frontal pole to vertex, vertex to
     occipital pole). The rest of the contour is a G1 chain of cubic segments with an
     explicit tangent at every node. Tangents, not corners, carry the join.
   - The cerebellum sits under the occipital lobe, behind the brainstem. The tentorium
     (fine line) separates them. The corpus callosum is a closed band over the striatum.
   - Routes are smooth quadratic curves that leave each source and enter each target,
     bowed by a stated amount so that bundles fan rather than stack.
   - Anchors sit on a 2-unit grid. Target rings share one radius; source discs share one.

   Marks (class names are the page contract)
   - .stroke          primary contour and interior contours (pathLength 1, --draw-order)
   - .stroke.fine     interior detail, one finer weight
   - .route           routes, id rt-<source>-<target>
   - .region          target rings, id r-<target>
   - .source          source discs, id s-<source>
   - .construction    faint reference lines, not drawn on, data-audit-ignore

   Colour and weight come from --fig-line, --fig-fine, --fig-accent, --fig-route, --fig-fill,
   --fig-w, --fig-w-fine, --fig-w-ring. Defaults fall back to currentColor.

   Draw-on note. Do not animate stroke-dasharray with pathLength under vector-effect
   non-scaling-stroke. Chrome scales the dash by the user-space length while drawing it
   in screen space, so any dash longer than the displayed/viewBox ratio truncates the
   path. The static figure has no dash and is complete at every size. A page that draws
   on should set dasharray per element as "k 1000", where k is the displayed px per
   viewBox unit, or fade with opacity. The markup carries pathLength="1" and
   --draw-order for that purpose.

   Usage: the markup is one <g class="bs"> with its own scoped <style>. Mount it inside
   <svg viewBox="..."> using BenchFigures.brainSchematic.viewBox. Add class "pre" to the
   group to hide it, remove it to reveal (opacity transition, staggered by --draw-order). */
(function () {
  window.BenchFigures = window.BenchFigures || {};

  const f = n => (Math.round(n * 100) / 100).toString();
  const rad = d => d * Math.PI / 180;
  const unit = v => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
  const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

  /* Open cubic chain through nodes [x, y, tangentDeg, handle?]. The tangent is the travel
     direction at the node and is shared by the segments either side (G1). The handle is a
     fraction of the chord: 0.36 is close to a circular arc; small values make a tight
     concave crotch. Returns the C commands only (no leading M). */
  function chain(nodes) {
    let d = '';
    const P = nodes.map(q => [q[0], q[1]]);
    const T = nodes.map(q => [Math.cos(rad(q[2])), Math.sin(rad(q[2]))]);
    const K = nodes.map(q => (q[3] == null ? 0.36 : q[3]));
    for (let i = 0; i < nodes.length - 1; i++) {
      const j = i + 1, L = dist(P[i], P[j]);
      const c1 = [P[i][0] + T[i][0] * K[i] * L, P[i][1] + T[i][1] * K[i] * L];
      const c2 = [P[j][0] - T[j][0] * K[j] * L, P[j][1] - T[j][1] * K[j] * L];
      d += ` C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(P[j][0])} ${f(P[j][1])}`;
    }
    return d;
  }

  /* Smooth route through waypoints (Catmull-Rom converted to cubic Beziers). The first and
     last points are trimmed to the disc and ring edges along the first and last legs. */
  function splineRoute(pts, rs, rt) {
    const p = pts.map(q => q.slice());
    const a = unit([p[1][0] - p[0][0], p[1][1] - p[0][1]]);
    const n = p.length, z = unit([p[n - 2][0] - p[n - 1][0], p[n - 2][1] - p[n - 1][1]]);
    p[0] = [p[0][0] + a[0] * rs, p[0][1] + a[1] * rs];
    p[n - 1] = [p[n - 1][0] + z[0] * rt, p[n - 1][1] + z[1] * rt];
    let d = `M${f(p[0][0])} ${f(p[0][1])}`;
    for (let i = 0; i < n - 1; i++) {
      const p0 = p[Math.max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(n - 1, i + 2)];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
    }
    return d;
  }

  /* ---------- anchors (2-unit grid) ---------- */
  const TARGET_R = 6;   /* every target ring */
  const SOURCE_R = 3.6; /* every source disc */

  const TARGETS = {
    pfc:  [146, 170],
    str:  [214, 258],
    hyp:  [330, 250],
    nac:  [196, 282],
    amy:  [166, 286]
  };
  const SOURCES = {
    tmn:   [316, 282],
    lc:    [340, 310],
    sn:    [310, 322],
    vta:   [342, 350],
    raphe: [346, 384]
  };

  /* routes: source, target, and the waypoints the curve passes through */
  const ROUTE_DEFS = [
    ['tmn',   'pfc', [[316, 282], [250, 222], [190, 190], [146, 170]]],
    ['lc',    'pfc', [[340, 310], [290, 266], [236, 232], [190, 200], [146, 170]]],
    ['sn',    'str', [[310, 322], [276, 302], [236, 280], [214, 258]]],
    ['vta',   'nac', [[342, 350], [282, 322], [240, 296], [196, 282]]],
    ['raphe', 'amy', [[346, 384], [358, 344], [322, 304], [262, 292], [206, 292], [166, 286]]]
  ];

  /* ---------- silhouette ---------- */
  const DOME = `M80 206 C80 139 165 84 270 84 C382 84 474 140 474 210`;
  const LOWER = [
    [474, 210, 90],        /* occipital pole, continues down */
    [452, 294, 62, 0.16],  /* tentorial notch (concave) */
    [492, 344, 90],        /* cerebellar bulge */
    [432, 394, 180],       /* cerebellar underside */
    [384, 392, 66, 0.26],  /* cerebellum meets brainstem (concave) */
    [404, 462, 150, 0.14], /* brainstem cut, back corner */
    [352, 468, 200, 0.14], /* brainstem cut, front corner */
    [290, 304, 222, 0.26], /* diencephalic base junction (concave) */
    [200, 302, 180]        /* base, heading west into the orbital quarter-ellipse */
  ];
  /* orbital surface and frontal pole: a quarter-ellipse (centre 200,206; radii 120, 96) */
  const ORBIT = ` C134 302 80 259 80 206`;
  const SILHOUETTE = DOME + chain(LOWER) + ORBIT + ' Z';

  /* ---------- interior fine contours ---------- */
  const FINE = {
    cc: `M246 206 C264 166 296 148 322 148 C352 148 376 176 384 214 C388 232 372 236 366 222 ` +
        `C358 202 344 186 320 182 C298 180 272 190 258 216 Z`,
    tent: `M452 294 C420 280 384 280 352 292`,
    fol1: `M402 352 Q440 336 482 350`,
    fol2: `M408 368 Q440 356 468 368`,
    fol3: `M390 382 Q410 374 426 380`
  };

  /* faint reference lines (construction) */
  const CONSTRUCTION = [
    `M96 256 L440 256`,   /* AC-PC plane */
    `M290 120 L290 470`   /* midline of the brainstem axis */
  ];

  /* ---------- build ---------- */
  let ord = 0;
  const next = () => ord++;
  const parts = [];

  CONSTRUCTION.forEach(d => parts.push(`<path class="construction" data-audit-ignore d="${d}"/>`));

  parts.push(`<path class="stroke" id="silhouette" style="--draw-order:${next()}" pathLength="1" d="${SILHOUETTE}"/>`);
  parts.push(`<path class="stroke fine" id="cc" style="--draw-order:${next()}" pathLength="1" d="${FINE.cc}"/>`);
  parts.push(`<path class="stroke fine" id="tentorium" style="--draw-order:${next()}" pathLength="1" d="${FINE.tent}"/>`);
  parts.push(`<path class="stroke fine" id="folia-1" style="--draw-order:${next()}" pathLength="1" d="${FINE.fol1}"/>`);
  parts.push(`<path class="stroke fine" id="folia-2" style="--draw-order:${next()}" pathLength="1" d="${FINE.fol2}"/>`);
  parts.push(`<path class="stroke fine" id="folia-3" style="--draw-order:${next()}" pathLength="1" d="${FINE.fol3}"/>`);

  const R = {};
  ROUTE_DEFS.forEach(([s, t, pts]) => {
    const key = `${s}-${t}`;
    const id = `rt-${key}`;
    const d = splineRoute(pts, SOURCE_R, TARGET_R);
    R[key] = d;
    parts.push(`<path class="stroke route" id="${id}" style="--draw-order:${next()}" pathLength="1" d="${d}"/>`);
  });

  const A = {};
  Object.entries(TARGETS).forEach(([k, [x, y]]) => {
    A[k] = [x, y];
    parts.push(`<circle class="stroke region" id="r-${k}" style="--draw-order:${next()}" pathLength="1" cx="${x}" cy="${y}" r="${TARGET_R}"/>`);
  });
  Object.entries(SOURCES).forEach(([k, [x, y]]) => {
    A[k] = [x, y];
    parts.push(`<circle class="source" id="s-${k}" style="--draw-order:${next()}" cx="${x}" cy="${y}" r="${SOURCE_R}"/>`);
  });

  const style = `<style>
    .bs .stroke{fill:none;stroke:var(--fig-line,currentColor);stroke-width:var(--fig-w,1.4);
      vector-effect:non-scaling-stroke;stroke-linecap:round;stroke-linejoin:round;
      transition:opacity 1.2s cubic-bezier(.16,1,.3,1);transition-delay:calc(var(--draw-order,0) * 180ms)}
    .bs .stroke.fine{stroke:var(--fig-fine,currentColor);stroke-width:var(--fig-w-fine,0.8)}
    .bs .route{stroke:var(--fig-route,var(--fig-fine,currentColor));stroke-width:var(--fig-w-fine,0.8)}
    .bs .region{fill:var(--fig-fill,none);stroke:var(--fig-line,currentColor);stroke-width:var(--fig-w-ring,1.2)}
    .bs .source{fill:var(--fig-accent,currentColor);stroke:none;
      transition:opacity 1s cubic-bezier(.16,1,.3,1);transition-delay:calc(var(--draw-order,0) * 180ms)}
    .bs .construction{fill:none;stroke:var(--fig-fine,currentColor);stroke-width:0.6;stroke-dasharray:2 4;opacity:.45}
    .bs.pre .stroke, .bs.pre .source{opacity:0}
  </style>`;

  const markup = `<g class="bs">${style}${parts.join('\n')}</g>`;

  /* Label slots: where a label may sit (outside the silhouette, or in clear interior)
     and the side a leader leaves from. */
  const labelSlots = {
    pfc:   { at: [44, 186], side: 'left' },
    str:   { at: [222, 196], side: 'above' },
    hyp:   { at: [354, 226], side: 'above' },
    nac:   { at: [150, 310], side: 'below' },
    amy:   { at: [70, 286], side: 'left' },
    tmn:   { at: [300, 262], side: 'left' },
    sn:    { at: [274, 352], side: 'below' },
    vta:   { at: [404, 318], side: 'right' },
    lc:    { at: [372, 262], side: 'right' },
    raphe: { at: [420, 436], side: 'right' }
  };

  window.BenchFigures.brainSchematic = {
    viewBox: [40, 60, 480, 440],
    markup,
    anchors: A,
    routes: R,
    labelSlots,
    notes:
      'Midsagittal circuit plate, frontal pole left. Targets (r-*) are identical rings; sources (s-*) identical discs; ' +
      'routes (rt-*) smooth quadratic curves. The silhouette is one G1 contour built from quarter-ellipses and cubic segments. ' +
      'Static figure has no dash, so it is complete at any size. Draw-on: see the note in the source. ' +
      'Colour via --fig-line, --fig-fine, --fig-accent, --fig-route. Set class "pre" on the group to hide.'
  };
})();
