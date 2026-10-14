/* bench-meta: the bench's own view metadata, kept out of bench.js and out of the data file.
 *
 * Loaded after the figure files and before bench.js. Figures are keyed by their name in window.BenchFigures; the page
 * picks one per view through FIG_KEYS in bench.js (brainGrays and bodyGrays: the Gray's Anatomy plates).
 *
 * Everything here is a view decision, not drug knowledge:
 *   ground      the wall. ground.byClass maps a drug's class (BENCH.drugs.<id>.class) to an Archive room, and the page takes
 *               the class's wall by default. ground.grounds lists every wall the page can show; ?ground=<name> overrides
 *               the class wall for review (atrium is the wall the bench first shipped on)
 *   sourceLabels how the source nuclei are named: 'short' (the default: each name is drawn at its slot wherever the band's
 *               slot table has one, and is named in the detail line otherwise) or 'hover' (a name shows only while its region
 *               is traced or held). ?srclabels=short|hover renders either for review
 *   figures     per figure: the title and caption, the routes the figure does not supply, the fill that lights each region or organ, the
 *               direction (degrees on screen: 0 right, 90 down) in which its numeral sits from its node, and per-numeral
 *               overrides (radius in CSS px, direction on a phone). creditShort is the credit on a short screen (one line)
 *   figureLit   how a lit element takes colour in the figure. Blocks ('an') is the one warm element in the rose and the
 *               key marks; in the figure its circuits and tints take neutral ink, and a lit node is neutral bone (round 5):
 *               the warm marks are the petals and the key marks only
 *   organAnchor the anchor that lights each body outline: an organ with no group of its own dims with its anchor
 *   sourceLabel where each source nucleus is named on the figure, per band (plate px; side 'right': the name starts at the
 *               point, side 'left': it ends there). A nucleus with no slot in a band is named in the detail line only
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
         stimulant umber, anything else celestial. A class with no entry takes 'other'. Round 5: oxblood is kept as the
         antipsychotic default (the page background equals the Archive D2 wall); cobalt and verdigris stay for review */
      byClass: {
        antipsychotic: 'oxblood', antidepressant: 'cobalt', anxiolytic: 'verdigris', hypnotic: 'verdigris',
        stimulant: 'umber', other: 'celestial'
      },
      grounds: ['atrium', 'oxblood', 'cobalt', 'verdigris', 'umber', 'celestial']
    },
    numeralPx: 20,
    /* how the source nuclei are named on the figure: 'short' (the default) or 'hover'. See the header.
       Why 'short' (round 5, the judges' read at 1920): the slot table places a name only where the clearance search found a
       clear box in that band (3.5 px around every stroke, no fill under the text). At 1920 all five names have a slot, so the
       default plate names its circuit's nuclei. At 1440 three names have a slot (LC, SN, raphe); VTA and TMN are named in the
       detail line when traced. At 1280 only raphe has a slot and the rest are named in the detail line. The round-4 default
       (hover only) left the 1920 default with no names at all. */
    sourceLabels: 'hover',   /* v3 figure: the five nuclei sit close in the midbrain and pons, so a name shows while its circuit is traced */
    figureLit: {
      an: { tint: 'var(--bone)', line: 'var(--bone-dim)', organ: 'var(--brass)' },
      /* the reuptake blue, lifted for a tint: at --fig-tint (42%) a lit region reaches 3:1 against every wall (bench.css) */
      ri: { tint: 'oklch(90% 0.09 250)' }
    },
    organAnchor: {
      head: 'head', heart: 'heart', vessels: 'heart', gut: 'gut', stomach: 'gut', liver: 'gut', metab: 'metab', pancreas: 'metab', bladder: 'metab'
    },
    /* the name slots, one table per band (bench.js bandOf): wide from 1600 px, mid from 1400 px, short on a screen 780 px high or under
       1400 px wide (1280 x 720, 1366 x 768). A slot is the nearest box found by a clearance search in plate units (tools/slots, run
       at each band's figure scale): 1.5 css px clear of every stroke, node, numeral and other name, and nearest to its own nucleus.
       side "right": the name starts at "at"; side "left": it ends there. The mid and short bands have no clear box for VTA beside its
       node, so VTA sits over a circuit there, with the name's wall-coloured halo keeping it legible (the one name on a stroke). */
    /* v3 figure (Gray 720 traced in the brain editor, figures/studio): one slot table for every band, in plate px. Each name sits
       beside its own nucleus on the side away from its circuit's route; with names shown only while their circuit is traced
       (sourceLabels 'hover'), a name never meets another name, and its wall-coloured halo keeps it legible where it crosses a line. */
    sourceLabel: {
      wide: {
        lc: { at: [333, 344], side: 'right' },
        sn: { at: [317, 297], side: 'right' },
        vta: { at: [294, 313], side: 'right' },
        tmn: { at: [271, 284], side: 'right' },
        raphe: { at: [292, 371], side: 'right' }
      },
      mid: {
        lc: { at: [333, 344], side: 'right' },
        sn: { at: [317, 297], side: 'right' },
        vta: { at: [294, 313], side: 'right' },
        tmn: { at: [271, 284], side: 'right' },
        raphe: { at: [292, 371], side: 'right' }
      },
      short: {
        lc: { at: [333, 344], side: 'right' },
        sn: { at: [317, 297], side: 'right' },
        vta: { at: [294, 313], side: 'right' },
        tmn: { at: [271, 284], side: 'right' },
        raphe: { at: [292, 371], side: 'right' }
      }
    },
    figures: {
      brainGrays: {
        title: 'Brain, mid-sagittal section, with circuits from source nuclei',
        caption: 'Fig. 1 · Mid-sagittal section, frontal pole to the left',
        /* the credit on a short screen: one line at 16 px in the figure column (bench.js creditText) */
        creditShort: "Gray's (1918), Fig. 720, H. V. Carter. Public domain.",
        /* the figure draws all five circuit routes (lc-pfc, sn-str, vta-nac, raphe-amy, tmn-hyp) */
        routes: {},
        fill: { pfc: 'r-pfc', hyp: 'r-hyp', str: 'r-str', nac: 'r-nac', amy: 'r-amy' },
        /* v3 figure: directions (degrees) and radii (css px) from the clearance search in figures/studio/slots/numerals.js, run at
           1920 x 1080 and 1440 x 900 (wide and mid share this table; scores summed) and at 1366 x 768 (short). Every numeral is clear
           of strokes, sulci and nodes except hyp, which touches a line in the mid and short bands: no spot near it is clear */
        dir: { pfc: 270, str: 270, nac: 90, hyp: 330, amy: 45 },
        radius: { pfc: 26, str: 26, nac: 26, hyp: 28, amy: 30 },
        short: {
          dir: { pfc: 270, str: 120, nac: 90, hyp: 150, amy: 45 },
          radius: { pfc: 20, str: 30, nac: 20, hyp: 20, amy: 24 }
        },
        /* on a phone (390 x 844), from the same search */
        phone: {
          dir: { pfc: 180, str: 105, nac: 165, hyp: 135, amy: 60 },
          radius: { pfc: 24, str: 34, nac: 36, hyp: 36, amy: 28 }
        }
      },
      bodyGrays: {
        title: 'Standing figure, front view, with organs',
        caption: 'Fig. 2 · Standing figure, front view, sex-neutral',
        creditShort: "Gray's (1918), Figs. 1212-24, H. V. Carter. Public domain.",
        /* the body's aorta and colon routes are data only; the body view has no circuit to light */
        routes: {},
        fill: { head: 'r-head', heart: 'r-heart', gut: 'r-gut', metab: 'r-metab' },
        /* the head and heart numerals sit left of their nodes, clear of the organ tints; the metabolism numeral sits left of its node */
        dir: { head: 180, heart: 180, metab: 180, gut: 0 },
        /* the head and heart numerals sit outside their tints (the head outside the skull, the heart in the untinted torso beside it);
           the gut numeral (3) sits right of its node inside the colon frame, 16 px out, which the frame's 88-unit interior leaves clear */
        radius: { head: 46, heart: 52 },
        radiusUnits: { gut: 40 },
        /* a short screen (720 px high) draws the body smaller: the gut numeral keeps its place inside the colon frame at 14 px */
        short: { dir: { head: 180, heart: 180, metab: 180, gut: 0 }, radius: { head: 38, heart: 30 } }
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
