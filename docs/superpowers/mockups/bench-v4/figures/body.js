/* Body figure: a standing human, front view, sex-neutral, 7.5 head heights.

   Conventions
   - Units: 1000 units from the vertex of the skull (y = 0) to the soles (y = 1000).
     One head (vertex to chin) is 133 units. The midline is x = 0.
   - The viewer's right is the person's left. Heart, stomach and the descending colon sit at x > 0;
     the liver sits at x < 0.
   - Landmarks: eyes y 70, nose base y 98, mouth y 116, chin y 132, nipple line y 266, navel y 400,
     crotch y 545, knee y 765, ankle y 950.
   - Breadths: bideltoid about 230 (1.7 heads), hips about 200 (1.5 heads), waist about 144.
   - Arms hang from the shoulder joint (88, 208). The upper arm leans 13 degrees out from the vertical,
     the forearm 4 degrees, the hand 6 degrees, so the arms sit slightly away from the torso.
     Feet are together, with the ankles at x = 22 and 5 units between the inner ankle edges.

   Construction
   - The silhouette is one closed contour. Its right half is an ordered list of key points; the left half
     is the mirror image taken in reverse order. Limbs are offsets of a centreline with a tapering
     half-width, so their edges are smooth by construction.
   - Every segment is a cubic Bezier from a uniform Catmull-Rom spline, so the contour is C1 through
     all smooth points. Points marked as corners take straight handles (armpit, toes, sole).
   - Interior structures are splines through hand-placed points, or short Bezier runs.

   Strokes: the contour is 1.6px and interior detail 1px, both non-scaling. Colours come from
   --fig-line (contour), --fig-fine (detail), --fig-fill (body fill) and --fig-organ-fill (organ fill,
   transparent by default) so a page can light an organ without touching the geometry. */
(function () {
  'use strict';
  window.BenchFigures = window.BenchFigures || {};

  var DEG = Math.PI / 180;

  function add(a, b) { return [a[0] + b[0], a[1] + b[1]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
  function mul(a, k) { return [a[0] * k, a[1] * k]; }
  function unit(v) { var l = Math.hypot(v[0], v[1]); return [v[0] / l, v[1] / l]; }
  function num(n) { return String(Math.round(n * 10) / 10); }
  function xy(p) { return num(p[0]) + ' ' + num(p[1]); }
  function corner(p) { return { p: p, corner: true }; }
  function toKey(q) { return Array.isArray(q) ? { p: q, corner: false } : q; }

  /* Uniform Catmull-Rom through the points, written as cubic Beziers. Corner points take straight
     handles on the side of the segment they touch. Closed splines wrap around. */
  function spline(list, closed) {
    var P = list.map(toKey);
    var n = P.length;
    function ix(i) { return closed ? ((i % n) + n) % n : Math.min(n - 1, Math.max(0, i)); }
    function at(i) { return P[ix(i)].p; }
    var d = 'M' + xy(P[0].p);
    var count = closed ? n : n - 1;
    for (var k = 0; k < count; k++) {
      var A = P[ix(k)], B = P[ix(k + 1)];
      var a = at(k), b = at(k + 1);
      var chord = sub(b, a);
      var ta = A.corner ? chord : mul(sub(at(k + 1), at(k - 1)), 0.5);
      var tb = B.corner ? chord : mul(sub(at(k + 2), at(k)), 0.5);
      var c1 = add(a, mul(ta, 1 / 3));
      var c2 = sub(b, mul(tb, 1 / 3));
      d += ' C' + xy(c1) + ' ' + xy(c2) + ' ' + xy(b);
    }
    if (closed) d += ' Z';
    return d;
  }

  /* Mirror the right half (top midline to crotch midline) into one closed loop. */
  function symmetric(right) {
    var R = right.map(toKey);
    var L = R.slice().reverse().map(function (q) {
      return { p: [-q.p[0], q.p[1]], corner: q.corner };
    });
    return R.concat(L.slice(1, -1));
  }

  /* Edge points of a limb centreline a to b. Samples are [[s, halfWidth], ...] with s from 0 at a to
     1 at b. The outer and inner edges may use different samples (the hand has a thumb on one side).
     The normal points to the viewer's right for any limb that hangs downward. */
  function limb(a, b, outS, inS) {
    var d = unit(sub(b, a));
    var n = [d[1], -d[0]];
    var out = [], inn = [];
    outS.forEach(function (s) {
      var c = add(a, mul(sub(b, a), s[0]));
      out.push(add(c, mul(n, s[1])));
    });
    (inS || outS).forEach(function (s) {
      var c = add(a, mul(sub(b, a), s[0]));
      inn.push(sub(c, mul(n, s[1])));
    });
    return { out: out, inn: inn };
  }

  /* ---- Limbs ---------------------------------------------------------------------------------- */
  var SHOULDER = [88, 208], ELBOW = [128, 376];
  var upper = limb(SHOULDER, ELBOW, [[0, 28], [0.25, 26], [0.5, 24], [0.75, 21.5], [1, 19]]);
  var WRIST = add(ELBOW, mul([Math.sin(4 * DEG), Math.cos(4 * DEG)], 146));
  var fore = limb(ELBOW, WRIST, [[0.25, 21], [0.6, 18], [0.9, 16.5], [1, 15.5]]);
  var TIP = add(WRIST, mul([Math.sin(6 * DEG), Math.cos(6 * DEG)], 112));
  var hand = limb(WRIST, TIP,
    [[0, 15], [0.25, 18], [0.4, 22], [0.6, 19], [0.8, 15], [0.92, 10]],
    [[0, 15], [0.25, 17], [0.5, 18], [0.75, 15], [0.92, 10]]);
  var HIP = [50, 500], KNEE = [34, 765], ANKLE = [22, 950];
  var thigh = limb(HIP, KNEE, [[0, 50], [0.1, 46], [0.2, 42], [0.5, 34], [0.8, 28], [1, 25]]);
  var shin = limb(KNEE, ANKLE, [[0.3, 27], [0.6, 21], [0.85, 16], [1, 15]]);
  var ARMPIT = [78, 275];

  /* ---- Silhouette ------------------------------------------------------------------------------ */
  var RIGHT = [].concat(
    // head, neck, trapezius and the deltoid cap
    [[0, 0], [16, 1.5], [30, 7], [39, 18], [44, 36], [45, 58], [43, 80], [38, 98], [32, 114],
     [28, 128], [27, 142], [44, 152], [66, 164], [86, 173], [100, 180], [109, 189]],
    // outer arm: upper arm, forearm, hand (with the thumb bulge), fingertip
    upper.out,
    fore.out,
    hand.out.slice(1),
    [TIP],
    // inner hand and forearm back up to the elbow, then the upper arm to the armpit
    hand.inn.slice().reverse(),
    fore.inn.slice(0, 3).reverse(),
    upper.inn.slice(2).reverse(),
    [corner(ARMPIT)],
    // torso side, waist to hip
    [[76, 310], [74, 345], [72, 380], [74, 410], [84, 444], [96, 474]],
    // outer leg: thigh, calf, ankle, foot
    thigh.out,
    shin.out,
    [[42, 966], [49, 980], [52, 992]],
    [corner([49, 1000]), corner([6, 1000])],
    // inner foot, calf, knee and thigh up to the crotch
    [[5.5, 975]],
    shin.inn.slice().reverse(),
    thigh.inn.slice(2).reverse(),
    [[0, 545]]
  );
  var contourD = spline(symmetric(RIGHT), true);

  /* ---- Head ------------------------------------------------------------------------------------ */
  var jawD = 'M-32 114 C-26 125 -13 131 0 132 C13 131 26 125 32 114';
  var noseD = 'M2 84 C3.5 90 3.5 94 1.5 97 Q0 98.5 -2 97.5';
  var mouthD = 'M-9 116 Q0 118.5 9 116';
  var eyeR = 'M6.5 70 C11.5 63.5 21.5 63.5 26.5 70 C21.5 76.5 11.5 76.5 6.5 70 Z';
  var eyeL = 'M-26.5 70 C-21.5 63.5 -11.5 63.5 -6.5 70 C-11.5 76.5 -21.5 76.5 -26.5 70 Z';
  var irisR = 'M13.3 70 a3.2 3.2 0 1 0 6.4 0 a3.2 3.2 0 1 0 -6.4 0';
  var irisL = 'M-19.7 70 a3.2 3.2 0 1 0 6.4 0 a3.2 3.2 0 1 0 -6.4 0';
  var navelD = 'M-3.5 400 Q0 404.5 3.5 400';

  /* ---- Organs ---------------------------------------------------------------------------------- */
  var heartD = spline([[4, 258], [14, 238], [28, 232], [42, 234], [52, 246], [55, 266],
    [48, 290], corner([40, 314]), [28, 300], [16, 286], [8, 272]], true);
  var archD = 'M12 242 C10 218 18 202 30 201 C42 200 48 214 46 232';
  var descendingD = 'M2 300 V372 M2 398 V430 M2 430 C2 437 -4 440 -10 444 M2 430 C2 437 8 440 14 444';
  var stomachD = spline([[16, 316], [30, 306], [44, 312], [54, 330], [52, 356], [40, 378],
    [22, 382], [10, 374], [10, 344]], true);
  var liverD = spline([[-6, 298], [-22, 284], [-44, 286], [-58, 302], [-62, 322], [-48, 342],
    [-30, 356], [-14, 362], [-6, 344]], true);
  var pancreasD = spline([[-26, 398], [-8, 390], [12, 390], [30, 384], [38, 392], [20, 400],
    [-4, 402]], true);
  var colonD = 'M-30 460 C-40 446 -42 432 -40 420 C-38 412 -30 410 -22 416 C-8 426 -4 436 0 438 ' +
    'C4 436 8 426 22 416 C30 410 38 412 40 420 C42 432 40 446 34 458 C30 466 22 468 16 466';
  var smallBowelA = 'M-16 452 C-8 463 8 463 16 452';
  var smallBowelB = 'M-8 464 C-3 471 3 471 8 464';
  var bladderD = spline([[0, 478], [14, 482], [20, 494], [16, 512], [0, 518], [-16, 512],
    [-20, 494], [-14, 482]], true);

  /* ---- Markup ---------------------------------------------------------------------------------- */
  function P(d) {
    return '<path pathLength="1" vector-effect="non-scaling-stroke" d="' + d + '"/>';
  }
  function G(id, order, inner, open) {
    var fill = open ? 'none' : 'var(--fig-organ-fill,transparent)';
    return '\n  <g class="region" id="' + id + '" style="--draw-order:' + order +
      ';stroke:var(--fig-fine,currentColor);stroke-width:1px;fill:' + fill + '">' +
      inner.map(P).join('') + '</g>';
  }

  var markup = '<g class="body-figure" style="fill:none;stroke-linecap:round;stroke-linejoin:round">' +
    '\n  <g class="region contour" id="r-body" style="--draw-order:0;stroke:var(--fig-line,currentColor);' +
    'stroke-width:1.6px;fill:var(--fig-fill,none)">' + P(contourD) + '</g>' +
    G('r-head', 1, [jawD, noseD], true) +
    G('r-eyes', 2, [eyeR, eyeL, irisR, irisL]) +
    G('r-mouth', 3, [mouthD], true) +
    G('r-liver', 4, [liverD]) +
    G('r-stomach', 5, [stomachD]) +
    G('r-pancreas', 6, [pancreasD]) +
    G('r-heart', 7, [heartD]) +
    G('r-vessels', 8, [archD, descendingD], true) +
    G('r-gut', 9, [colonD, smallBowelA, smallBowelB], true) +
    G('r-bladder', 10, [bladderD]) +
    G('r-navel', 11, [navelD], true) +
    '\n</g>';

  /* ---- Anchors, label slots, routes ------------------------------------------------------------ */
  var anchors = {
    head: [0, 44],
    eyes: [0, 70],
    mouth: [0, 116],
    heart: [30, 272],
    vessels: [22, 206],
    stomach: [30, 344],
    gut: [0, 448],
    liver: [-28, 326],
    pancreas: [8, 394],
    bladder: [0, 498],
    metab: [-14, 378],
    skin: [-upper.out[2][0], upper.out[2][1]]
  };

  var labelSlots = {
    eyes: { at: [-214, 62], side: 'left' },
    mouth: { at: [-214, 118], side: 'left' },
    skin: { at: [-214, 286], side: 'left' },
    liver: { at: [-214, 326], side: 'left' },
    metab: { at: [-214, 374], side: 'left' },
    pancreas: { at: [-214, 402], side: 'left' },
    head: { at: [214, 40], side: 'right' },
    vessels: { at: [214, 200], side: 'right' },
    heart: { at: [214, 264], side: 'right' },
    stomach: { at: [214, 330], side: 'right' },
    gut: { at: [214, 446], side: 'right' },
    bladder: { at: [214, 500], side: 'right' }
  };

  var routes = {
    aorta: archD,
    descending: descendingD,
    colon: colonD
  };

  window.BenchFigures.body = {
    viewBox: [-240, -14, 480, 1028],
    markup: markup,
    anchors: anchors,
    routes: routes,
    labelSlots: labelSlots,
    notes: 'Standing front view, sex-neutral, 7.5 head heights (1000 units, vertex to soles). ' +
      'Midline x = 0; viewer right is the person left (heart, stomach, descending colon at x > 0; ' +
      'liver at x < 0). Silhouette is one closed contour built from Catmull-Rom Beziers. ' +
      'Organs are unfilled outlines with --fig-fine; --fig-organ-fill lights a region. ' +
      'Label slots sit outside the silhouette at x = +/-214; side says which side of the body the label sits on.'
  };
})();
