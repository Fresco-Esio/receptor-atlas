# Archive grammar for bench-v4

Sources: `public/receptor-function.html`, `public/assets/tokens.css`, `public/assets/base.css`. Values are computed styles at 1440 wide unless noted. Screenshots: `bench-v4/brief/shots/`. Not captured: `#/entry/16` at 1920 (render timed out); audit runs on entry pages hung, so entry numbers come from measured boxes.

Borrow the caps display type, 1px brass hairlines, one warm accent, one easing curve and the left-edge discipline. Do not borrow hall kickers (no-eyebrow rule), 11px mono labels (too small for the bench), centred text blocks, the 70rem manifesto container, or a 1440px column floating in 1920px.

## 1. Palette

One wall per room. The body background eases over 1.4s when a hall crosses the viewport's middle band.

| Room | Token, oklch | Hex (approx.) | Used for |
|---|---|---|---|
| atrium | wall-atrium 17% .012 75 | #130f0a | hero, manifesto |
| celestial | wall-celestial 16% .018 280 | #0c0c15 | Hall I |
| oxblood | wall-oxblood 26% .065 25 | #3e1513 | Hall II and its entries |
| cobalt | wall-cobalt 17% .05 255 | #010f24 | Hall III |
| verdigris | wall-verdigris 19% .028 155 | #09170e | Hall IV |
| umber | wall-umber 22% .05 58 | #2b1401 | Hall V |
| vault | wall-vault 14% .01 75 | #0c0905 | catalogue, colophon |

Inks: `bone` 93% .012 85 (#ebe7df) for headings, lede and hover. `bone-dim` 72% .015 85 (#a9a49a) for body and default strokes. `bone-faint` 63% .013 85 (#8d8980) for labels, captions and metadata.

Metal: `brass` 70% .055 80 (#b19b78) at 28% alpha for hairlines, the rail, diamonds and the numeral outline; 14% for faint rules; full strength for focus rings and the loupe rim.

Accent: `vermilion` 62% .19 35 (#e14d28), used only for hall kickers, entry numbers, one warm stroke per figure, one manifesto em phrase, hover and selection. Keep it to one vermilion text run per view.

## 2. Type

Marcellus 400 (display, the only weight), Schibsted Grotesk 400 (body), Fragment Mono 400 (all labels). All three rendered.

| Role | Size at 1440 (source clamp) | Leading | Tracking | Case |
|---|---|---|---|---|
| Hero title | 176px (3.2rem, 13vw, 11rem) | 1.04 | .08em | caps, centred |
| Hall heading | 89.6px (2.6rem, 6.5vw, 5.6rem) | 1.08 | .04em | caps, max 14ch |
| Entry title | 86.4px (2.6rem, 6.5vw, 5.4rem) | 1.06 | .04em | caps, max 16ch |
| Catalogue heading | 73.6px (2.4rem, 5.5vw, 4.6rem) | — | .05em | caps |
| Manifesto | 49.6px (1.6rem, 3.6vw, 3.1rem) | 1.35 | 0 | sentence |
| Plate name | 43.2px (1.7rem, 3.2vw, 2.7rem) | 1.18 | .03em | title case |
| Hall numeral | 416px (11rem, 30vw, 26rem) | 1 | — | outline only |
| Lede | 20.8px (1.1rem, 1.6vw, 1.3rem) | 1.65 | 0 | sentence, bone |
| Body | 17px (1.0625rem) | 1.65 | 0 | sentence, bone-dim |
| Catalogue title | 23.2px (1.1rem, 2vw, 1.45rem) | — | .03em | title case |
| Mono label | 11px (--lbl) to 12.8px | — | .14 to .32em | caps |

Display type is set in caps with positive tracking. Line breaks come from a `max-width` in ch, so titles wrap to two lines by design. There is no weight change and no italic; `em` changes colour only. The hall numeral is a 1px brass text-stroke with a transparent fill, placed behind the heading at the right.

Measures: plate abstract 48ch (499px), hall description 52ch (540px), entry body 55ch, but the 517px entry column binds first.

## 3. Grid and spacing

- Halls, plates and catalogue sit in a 90rem (1440px) container with side padding clamp(1.4rem, 8vw, 9rem): a 115.2px left edge at 1440, 144px at 1920.
- Entry page: 86rem (1376px). Top padding clamp(4rem, 9vh, 6.5rem). Side padding clamp(1.4rem, 7vw, 8rem) (100.8px). Columns 1.05fr and 0.95fr (571px and 517px), gap clamp(2.5rem, 6vw, 6rem) (86.4px).
- Entry column lines at 1440: identity x=133, text x=790.
- Plate: two 561.6px columns, 86.4px gap. Figure column x=115, text column x=763. Even plates swap the figure to the right.
- Vertical rhythm: hall padding clamp(5rem, 14vh, 10rem); hall head clamp(3rem, 9vh, 6rem); plate clamp(4rem, 11vh, 8rem); catalogue clamp(6rem, 16vh, 11rem). Catalogue rows: 21.6px padding-block, columns 6rem, 1fr, auto, auto.
- Rail: fixed 1px brass line at x=35.2px, 72vh tall, 5px diamonds at each room.
- Breakpoints: 900px (entry stacks), 860px (plates stack), 720px (rail hides).
- Defect at 1920: the 1440px container floats in 240px margins while the rail stays at x=35.

## 4. Figure language

- Every figure uses a 520 x 420 viewBox at 100% width.
- Stroke is 1 CSS px at every size (`vector-effect: non-scaling-stroke`). Fill is none. No linecap or linejoin is set.
- Geometry only. Helices are rounded rects 20 x 140 (rx 10) at x = 110, 160 ... 410, between y 150 and 290. Membrane rails run at y 150 and 290, x 46 to 474. Loops are cubic arcs 44 deep. Channels are 4 or 5 subunit circles (r 66) on a radius-116 ring around a pore (r 34). Transporters are two trapezoid bundles with a substrate circle (r 15).
- Three tones: default `bone-dim`; `.faint` brass at 28%; `.warm` vermilion. Each plate has one warm element, chosen by index so plates differ.
- Labels: none on the figure. A centred caption sits 1.1rem below it, in 11px mono caps with .18em tracking, numbered "Fig. N · ...". Nothing sits on a stroke and there are no leader lines.
- Draw-on: each path has `pathLength="1"`, `stroke-dasharray: 1`, `stroke-dashoffset: 1`. `.is-in` sets the offset to 0 over 2.4s, delayed by `--draw-order` x 180ms. Order: membrane 0, helices 1 to 3, loops and termini 2, ligand 3, G-protein 4 and 5. The caption fades in at 1.4s.
- Fine-pointer hover: a 200px radial brass glow at 10% (`screen` blend) and a 170px loupe at 2.2x zoom. Figures parallax at -6% of their offset from viewport centre.

## 5. Motion

- One curve everywhere, `cubic-bezier(0.16, 1, 0.3, 1)`. The only linear motion is the 240s hero ring rotation.
- Hero: letters rise 1.3s, staggered 55ms from 0.35s. Est. line fades at 0.15s, sub at 1.3s, cue at 2s.
- Manifesto lines: 1.1s, 110ms apart.
- Hall head: kicker, heading and description rise 24px over 1s, at 0, 0.1s and 0.2s. The rule scales from the left over 1.4s after 0.3s.
- Plate text: 0.9s, rising 22px, at 0.12s, 0.22s and 0.32s. The figure draws first; its caption comes last.
- Catalogue rows: 0.8s, 70ms apart, sliding 32px. Entry blocks: 0.9s, 90ms per step, rising 26px, in this order: crumb, number, title, figure, lede, body, tags, provenance, nav.
- Accession numbers count up over 900ms (expo-out) once 60% visible. Plate-to-entry flight 680ms. Walking between plates 340ms, drifting 48px.
- Each block plays once at 18% visible, with a bottom root margin of -8%. Reduced motion sets every duration to 0.001s and draws strokes complete.

## 6. Composition

Refinement comes from one left edge per block, a single hairline divider, measures of 48 to 55ch, figures on a half column with the caption as their only text, one accent, and slow motion ordered by reading.

Never done: centred body text (only the hero, captions and colophon are centred); text on strokes; a second accent; bold or italic; scaled stroke widths; decorative gradients beyond the flashlight; shadows beyond the loupe; icons (it uses a diamond glyph and arrows); chrome radii above 3px, except the loupe.

Measured defects to avoid:
- Manifesto text starts at x=275 (70rem container) while hall headings start at x=115. Two left edges on one page.
- A plate's drawing starts near x=165, not the column line at 115, because of the 46/520 viewBox margin. With the centred caption, the plate has three edges.
- Hall III at 1440: "THE NORADRENERGIC" runs to about x=1090 and collides with the outline numeral from about x=1068. An unbreakable word overflows the 14ch limit.
- Home-plate accession numbers ("No. 001") are bone-dim, not vermilion, because `.plate-text > p` overrides `.plate-no`. On entry pages they are vermilion.
- The entry provenance grid showed no value on its "Presentation" row in the #7 capture.
- Audit frame metrics are distorted by the fixed INDEX and ATLAS tabs. Use measured boxes instead.

## 7. Refinement moves

1. Choose two column lines per screen (115 and 763 at 1440) and start every block on one of them.
2. Remove the figure's viewBox margin so its leftmost point touches the column line.
3. Put every section in one 90rem container, the manifesto included.
4. Give each hall heading a numeral lane: measure its longest word and keep it clear of the numeral.
5. Keep one vertical ladder (9vh, 11vh, 14vh, 16vh) and collapse it under 720px.
6. Set body at 17px and 1.65 leading, 48 to 55ch, never wider than its column.
7. Build figures from circles, rounded rects and cubic arcs on fixed constants, so nothing is hand-placed or sketched.
8. Use exactly one warm element per figure, with a varied index.
9. Number captions "Fig. N ·" in 11px mono caps, centred, fading in after the figure finishes drawing.
10. Reveal in reading order on one curve, 80 to 110ms apart. Count numbers up over 900ms.
11. Use 1px brass at 28% as the only divider, drawn from the left after its heading. Box only data.
12. Keep vermilion to one text run and one warm stroke per view.
