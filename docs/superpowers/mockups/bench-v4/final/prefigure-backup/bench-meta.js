/* bench-meta: the bench's own view metadata, kept out of bench.js and out of the data file.
 *
 * Loaded after the figure files and before bench.js. Figures are keyed by their name in window.BenchFigures; the page
 * picks one per view through FIG_KEYS in bench.js (brainGrays and bodyGrays: the Gray's Anatomy plates).
 *
 * Everything here is a view decision, not drug knowledge:
 *   ground      the wall. ground.byClass maps a drug's class (BENCH.drugs.<id>.class) to an Archive room, and the page takes
 *               the class's wall by default. ground.grounds lists every wall the page can show; ?ground=<name> overrides
 *               the class wall for review (atrium is the wall the bench first shipped on)
 *   sourceLabels how the source nuclei are named: 'short' (LC, SN, VTA, raphe, TMN always shown at their label slots) or
 *               'hover' (a label shows only when its region is traced or held, and the detail line names the nucleus).
 *               The integrator picks one; ?srclabels=short|hover renders either for review
 *   figures     per figure: the title and caption, the routes the figure does not supply, the fill that lights each region or organ, the
 *               direction (degrees on screen: 0 right, 90 down) in which its numeral sits from its node, and per-numeral
 *               overrides (radius in CSS px, direction on a phone)
 *   figureLit   how a lit element takes colour in the figure. Blocks ('an') is the one warm element in the rose and the
 *               key marks; in the figure its circuits, tints and outlines take neutral ink, and only the node at each end
 *               of a circuit takes the action colour (one warm element dominates the figure).
 *   organAnchor the anchor that lights each body outline: an organ with no group of its own dims with its anchor
 *   sourceLabel where each source nucleus is named on the figure (plate px; side: 'left' or 'right' of the anchor)
 *   numeralPx   the radial distance of a numeral from its node, in CSS pixels
 *
 * Drug anchor ids. A drug takes the figure's fixed anchor ids: its regions use pfc, str, nac, hyp, amy (the mind
 * figure), its organs use head, heart, gut, metab (the body figure), and each region's source is one of lc, sn, vta,
 * raphe, tmn (the nuclei the figure draws). A new drug with other regions needs its figure to supply the anchors first.
 */
(function (G) {
  'use strict';
  G.BenchMeta = {
    ground: {
      /* the Archive room walls (tokens.css): antipsychotic oxblood, antidepressant cobalt, anxiolytic and hypnotic verdigris,
         stimulant umber, anything else celestial. A class with no entry takes 'other' */
      byClass: {
        antipsychotic: 'oxblood', antidepressant: 'cobalt', anxiolytic: 'verdigris', hypnotic: 'verdigris',
        stimulant: 'umber', other: 'celestial'
      },
      grounds: ['atrium', 'oxblood', 'cobalt', 'verdigris', 'umber', 'celestial']
    },
    numeralPx: 20,
    /* how the source nuclei are named on the figure: 'short' (always shown) or 'hover' (shown when traced or held). See the header */
    sourceLabels: 'short',
    figureLit: {
      an: { tint: 'var(--bone)', line: 'var(--bone-dim)', organ: 'var(--bone)' },
      /* the reuptake blue, lifted for a tint: at --fig-tint (42%) a lit region reaches 3:1 against every wall (bench.css) */
      ri: { tint: 'oklch(90% 0.09 250)' }
    },
    organAnchor: {
      head: 'head', heart: 'heart', vessels: 'heart', gut: 'gut', stomach: 'gut', liver: 'gut', metab: 'metab', pancreas: 'metab', bladder: 'metab'
    },
    sourceLabel: {
      /* brainGrays v2 (figures/brain-grays.js, labelSlots): each name sits in a spot that clears every visible stroke,
         checked by a clearance search at 1920 (figure units, the label's left edge at 'at'). lc, sn, raphe and tmn clear
         every stroke. vta has no clear static spot in the midbrain (its circuit crosses the only open space): reported open */
      lc: { at: [265.2, 356], side: 'right' },
      sn: { at: [302.2, 309], side: 'right' },
      vta: { at: [246, 332], side: 'right' },
      raphe: { at: [276, 470], side: 'right' },
      tmn: { at: [198.8, 305], side: 'right' }
    },
    figures: {
      brainGrays: {
        title: 'Brain, mid-sagittal section, with circuits from source nuclei',
        caption: 'Fig. 1 · Mid-sagittal section, frontal pole to the left',
        /* the figure draws all five circuit routes (lc-pfc, sn-str, vta-nac, raphe-amy, tmn-hyp) */
        routes: {},
        fill: { pfc: 'r-pfc', hyp: 'r-hyp', str: 'r-str', nac: 'r-nac', amy: 'r-amy' },
        /* brainGrays v2: each numeral takes the direction and radius a clearance search over every drawn stroke and route
           found clearest at 1920 (plate units; the radius is css px, here one css px per unit) */
        dir: { pfc: 90, str: 90, nac: 90, hyp: 180, amy: 270 },
        radius: { hyp: 24 },
        /* on a phone (about 0.58 css px to the unit) the search gave these directions and radii (css px); hyp has no clear spot at 375 */
        phone: {
          dir: { pfc: 75, str: 150, nac: 75, hyp: 315, amy: 225 },
          radius: { pfc: 19, str: 21, nac: 16, hyp: 21, amy: 19 }
        }
      },
      bodyGrays: {
        title: 'Standing figure, front view, with organs',
        caption: 'Fig. 2 · Standing figure, front view, sex-neutral',
        /* the body's aorta and colon routes are data only; the body view has no circuit to light */
        routes: {},
        fill: { head: 'r-head', heart: 'r-heart', gut: 'r-gut', metab: 'r-metab' },
        dir: { head: 0, heart: 0, metab: 180, gut: 90 },   /* metab: left of the node, between the transverse colon and the small bowel */
        /* on a short desktop screen (720 px high) the figure is smaller: the directions a clearance search found clear of the organ outlines there */
        short: { dir: { head: 0, heart: 45, metab: 180, gut: 135 } }
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
