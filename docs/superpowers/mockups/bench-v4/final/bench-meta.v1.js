/* bench-meta: the bench's own view metadata, kept out of bench.js and out of the data file.
 *
 * Loaded after the figure files and before bench.js. Figures are keyed by their name in window.BenchFigures; the page
 * picks one per view through FIG_KEYS in bench.js (brainGrays and bodyGrays: the Gray's Anatomy plates).
 *
 * Everything here is a view decision, not drug knowledge:
 *   ground      the two walls the page offers (?ground=atrium or ?ground=oxblood); the class mapping was dropped
 *               until a second drug exists
 *   figures     per figure: the routes the figure does not supply, the fill that lights each region or organ, the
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
    ground: ['atrium', 'oxblood'],
    numeralPx: 20,
    figureLit: {
      an: { tint: 'var(--bone)', line: 'var(--bone-dim)', organ: 'var(--bone)' },
      /* the reuptake blue, lifted for a tint: a lit region on the oxblood wall keeps its hue (measured composite was grey) */
      ri: { tint: 'oklch(78% 0.12 250)' }
    },
    organAnchor: {
      head: 'head', heart: 'heart', vessels: 'heart', gut: 'gut', stomach: 'gut', liver: 'gut', metab: 'metab', pancreas: 'metab', bladder: 'metab'
    },
    sourceLabel: {
      /* found by a clearance search over every drawn stroke at 1920 (figure units). lc and vta clear every stroke;
         raphe is 2 units off the cerebellar edge; sn and tmn sit inside the midbrain and hypothalamus outlines,
         where no spot within 22 units is clear (reported as open) */
      lc: { at: [294.7, 351.7], side: 'left' },
      sn: { at: [324, 302], side: 'right' },
      vta: { at: [285, 329.1], side: 'left' },
      raphe: { at: [340, 390], side: 'right' },
      tmn: { at: [258, 300], side: 'right' }
    },
    figures: {
      brainGrays: {
        /* the figure draws all five circuit routes (lc-pfc, sn-str, vta-nac, raphe-amy, tmn-hyp) */
        routes: {},
        fill: { pfc: 'r-pfc', hyp: 'r-hyp', str: 'r-str', nac: 'r-nac', amy: 'r-amy' },
        dir: { pfc: 160, str: 90, nac: 110, hyp: 270, amy: 240 },   /* amy: up-left, clear of the outline corner below the node */
        radius: { hyp: 14 },                                          /* hyp: the numeral sits just above its node, inside the hypothalamus, 3 units clear of its top edge */
        /* on a phone the figure is 0.59 px to the unit and the nodes sit close: each numeral takes the side (and radius, css px)
           that a search over every drawn stroke found clearest at 375 px. hyp has no clear spot: it sits above its node. */
        phone: {
          dir: { pfc: 150, str: 105, nac: 90, hyp: 200, amy: 210 },
          radius: { pfc: 15, str: 19, nac: 17, hyp: 13, amy: 17 }
        }
      },
      bodyGrays: {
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
