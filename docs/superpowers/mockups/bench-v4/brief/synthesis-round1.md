# Judge panel synthesis: Receptor Atlas medication bench, v4

## 1. Ranking

Scores are out of 10, taken from the judge reports. Averages are across the three lenses.

| Direction | Craft | Kinship | Function | Average |
|---|---|---|---|---|
| 1. The Plate | 5 | 5.5 | 6 | **5.5** |
| 2. The Atlas Folio | 5 | 5 | 6 | **5.3** |
| 3. The Instrument | 5 | 5 | 5 | **5.0** |

No direction clears the owner's bar. The spread is half a point. The Plate is the calmest and reads most like one plate. The Atlas is the most legible as a figure but the busiest. The Instrument fails the alignment complaint most plainly.

Sub-scores that bear on the owner's complaints:

| Sub-score (lens) | Plate | Atlas | Instrument |
|---|---|---|---|
| Grid discipline (craft) | 5 | 7 | 4 |
| Alignment (craft) | 4 | 6 | 4 |
| Figure quality (craft) | 4 | 4 | 3 |
| Full-screen composition (craft) | 6 | 6 | 5 |
| Archive kinship (kinship) | 6 | 6 | 5 |
| Restraint (kinship) | 7 | 4 | 6 |
| Symptom emphasis (function) | 8 | 8 | 7 |
| Code quality (function) | 6 | 6 | 5 |

What I saw in the 1920x1080 and 1440x900 renders: the Plate has a clean three-column frame with the rose and key tops near one line, but the brain is small and floats above a large void. The Atlas reads as a labelled diagram, but its long leaders run across the cortex and the 1440 label stubs crowd the brain. The Instrument has leaders tangled through the frontal lobe, uneven tops, and a wide gap in the bottom band.

**The Plate (5.5).** Right: the three-column frame holds at 1920 and 1440. Typography is the strongest of the three: Marcellus caps for the drug name at Archive display scale, Marcellus group heads with "from <nucleus>" lines, Schibsted names at 22 px at 1920, and no eyebrows. Numerals replace leaders, so the figure has no crossing lines. The time track is a clean base rule. Wrong: the brain is the least resolved and sits in a void (about y 646 to 809 at 1920). The frontal wash ends in a hard seam. The rose is about 16 px left of its column centre. The numerals float 30 to 45 px from their nodes. The rose key wraps to two lines, the rose rings have no pKi unit, and there is no legend for the circle and diamond shapes. Inactive names are dimmed grey, and the trace dims rows only to 0.8.

**The Atlas Folio (5.3).** Right: the best grid (grid discipline 7). The two-edge system holds, with the label column and the track on one left edge and the key and tools on one right edge. The brain is the largest figure. Its right-hand "feeds <nucleus>" labels are a good teaching device. Wrong: restraint is the weakest (4). It has ten leaders, five of them 600 to 700 px long across the cortex and cerebellum, and the leaders attach to nodes inside the cortex. The compare header reads "30050 mg a day". The rose has 14 spokes for eight petals. Body view has cartoon facial features. The intro runs to about 2.5 s. The leader search is an exhaustive permutation (about 3.6 million orders at 10 anchors) run on every resize. The `leaderCrossings` check counts hidden leaders.

**The Instrument (5.0).** Right: the engraved log time track with major and minor ticks, the dose rail with minor ticks every 25 mg, the register's mark system with row collapse, and a mirrored brain with the frontal lobe facing the register. Wrong: the brain, rose and first register heading start at visibly different heights (about y 160, 229 and 183 at 1920). The time block starts at x 962, off the 662 line used by the bottom rule. There is a gap of about 340 px in the bottom band. Five leaders cross the frontal lobe. The compare header shows "400 50" with no labels. Pending and only-pin names are dimmed grey. Phone Body rows show in Mind view because a `.key-list { display:flex }` rule overrides the toggle. The hypothalamus route reports a computed stroke of none (see caveats).

## 2. Figure

- **brainAnatomical** (the shared `brain-anatomical.js`, unmodified in the Plate and redrawn with dashed halos and a frontal slab in the Atlas): figure quality 4 in both craft reviews. It reads as a mid-sagittal section with a corpus callosum, sulci and a frontal lobe. Its defects are a pear-shaped brainstem, a cerebellum as a detached ellipse with two arcs, random sulcus hairlines, and a hard frontal seam.
- **brainSchematic** (the Instrument): figure quality 3. It reads as a silhouette with a stalk brainstem, a hooked callosum arc, a truncated cerebellum and temporal lobe, and stray folia arcs. Its one advantage is orienting the frontal lobe toward the register.
- **Verdict:** brainAnatomical is the better base. Use it as the anatomical reference for region positions. Neither should ship as is. Redraw the section with construction rules, and define the figure and its node anchors in one file, because the node coordinates depend on the drawing.
- **Body figure (`body.js`, all three):** unfinished in every direction. It has cartoon eyes and mouth (Atlas and Instrument), blob organs, stub feet, and a figure about 200 px wide in a column of about 600 px. Body is secondary under ruling 1. Remove the facial features, use one stroke weight, simplify the organs into the hairline language, and fill the column. Alternatively, label Body as schematic in this build.

## 3. Recommendation

**Take The Plate forward as the base** (`O:/Receptor Museum/atlas-app/docs/superpowers/mockups/bench-v4/plate/`). It scores highest on average and on kinship, ties for top on function, and has the least clutter. It was built from scratch as the owner asked. Do not restart: its three-line frame, type system and key are the reusable skeleton. The work is in the figure, the compare header and the chrome.

**Graft from The Atlas:**
- The two-edge grid as an enforced rule: one left line for figure and track, one right edge for key, tools and track.
- A single label system for Mind and Body, so Body is a second figure in the same system.
- The "feeds <nucleus>" second line under source names, if the owner keeps labels (see decision 2).
- One accent stroke for the lit structure, as in the Archive's single red helix.

**Graft from The Instrument:**
- The engraved log track: minor and major ticks, peak, half-life and steady-state labels above the rule, and a current-time marker.
- The dose rail's minor ticks every 25 mg, with right-aligned end labels.
- The register's mark system and row collapse via `grid-template-rows`.
- The compare header concept: pinned and current doses as two numeral columns, with the time point in the unit line.
- The one-line legend "Circle relieves. Diamond can cause. The fill rises as the effect builds." (must fit on one line).

**Graft from the Archive (kinship):**
- The hairline left rail with diamond ticks, as the time-axis spine.
- The Archive's room ground (oxblood for D2), if the owner chooses it (decision 1).
- Bone hairlines plus one accent stroke.
- Marcellus display scale for the drug name, which the Plate already uses.

**Consolidated must-fix list (most impact first):**

1. **Redraw the medial section** as one bench-owned figure with its node anchors. Use closed organic outlines. Attach the cerebellum to a tapering brainstem with a pons and medulla. Add the temporal lobe. Make the frontal boundary a curve with no vertical seam. Build sulci from a few arcs that end on the outline. Use one hairline weight plus one accent for the lit structure. Remove dashed halos, the dotted crosshair and stray strokes. Verify at 2x. (All three.)
2. **Lock the grid.** Put the figure and time track on one left line, and the key, tools and track on one right edge. Remove the 6.5 to 9 px insets. Move the time block to the figure line (Instrument, x 962 to 662). Centre the rose on its column (Plate 16 px left; Instrument 14 px left). Define the top line by drawn content (brain crown, rose disc, first key cap), not box tops. Use one base line.
3. **Close the vertical voids.** Scale the figure to the column height. Close the Plate void under the brain, the Instrument's 340 px bottom gap and its 580 to 790 dead zone, and the Atlas's 150 px band above the rose.
4. **Attach numerals by fixed radial offsets** of about 14 px per node. Remove the hand-set `NUM_BRAIN` offsets. If leaders are kept instead, no leader may cross the cortex, and right-hand leaders should be under 300 px.
5. **Rebuild the compare header.** Put "pinned 400" and "now 50" as two labelled numeral columns on one baseline, over the twin-mark columns. Use the unit line "mg a day, 2 weeks in". Reserve the header row so the key does not move when a dose is pinned (the Plate's first group drops about 30 px). Rename "Clear 400 mg" to "Clear comparison".
6. **Remove faded inactive names** (ruling 3). Show inactive names at full ink with an empty glyph slot. Fix the Plate's bone-dim `.row .nm`, the Atlas's grey gone rows, and the Instrument's pending and only-pin names. Collapse gone rows with a 420 ms transition. The Atlas has no collapse, and the Plate's is instant.
7. **Make trace dimming real opacity.** Set rows (name and mark together) to about 0.12 to 0.15, and labels and groups to about 0.15. The Plate's `.row.dim` is 0.8, and `.grp.dim` is overridden by the intro's fill mode. The Instrument dims by colour only. Re-measure with hover on Depressed mood.
8. **Keep the rose key on one line** from 1280 to 1920 (`white-space: nowrap`). All three wrap. Add "pKi" to the ring scale (the Plate has none). Keep one shape legend on that line, or retire the second shape.
9. **Fix rose geometry.** Draw spokes only at the eight receptor angles (Atlas has 14). Remove the duplicate top spoke (Instrument). Keep ring numerals 6 to 9 in an unobstructed gap. At 800 mg the NET petal covers the "6" (Instrument), and at 1280 numerals cross spokes. Make the rose at least about 220 px across at 1280 (Plate 140 to 240, Instrument about 150).
10. **Place the held-symptom sentence directly under the held row** in the key column. It is currently under the time readout (Plate), under the readout (Atlas) and under the brain (Instrument). Keep the plain-language reason: "relieved because quetiapine blocks reuptake at NET and blocks 5-HT2A".
11. **Move the time readout beside its control.** "2 weeks in" sits about 1000 px from the thumb (Plate and Atlas). On phones, stagger "peak", "half-life" and "steady state" so they do not run together.
12. **Raise the text floor.** Use at least 16 px at 1920, with key names at 22 px. Tick labels, notes and legend are 14 to 15 px (Atlas, Instrument). The Plate's rose labels are 13 to 14 px at 1280, and key names are 16 to 17 px there. The 1280 policy is a decision (decision 7).
13. **Fix readout numerals.** The Marcellus old-style 3 and 5 drop below the baseline in "300" and "50" (Instrument). Use lining Schibsted for all readouts and verify at 2x.
14. **Fix the hypothalamus route** in the Instrument. `#rt-tmn-hyp` is appended outside the `.bs` group, so its computed stroke is none. Move it inside and confirm the lit colour. Check the Plate and Atlas routes too.
15. **Fix the phone (375) layout.** Keep the figure caption clear of the brainstem (Plate). Align the Mind/Body row to the 16 px gutter (Plate, Instrument). Scope the Instrument's `.key-list` display rule so Body rows do not show in Mind view. Bring the dose and time controls within one screen, or use a sticky bar.
16. **Redraw Body** as described in section 2, or label it schematic.
17. **Fix 1280x720 margins.** Use at least 24 px top and bottom, and equal left and right margins (Plate has 64 and 55). The Instrument's register ends 13 px above the bottom rule.
18. **Code: move data out of `bench.js`.** Move the drug, region and source maps, `NUM_BRAIN` and `NUM_BODY`, `BRAIN_ROUTES` (including the `'tmn-hyp'` literal), organ IDs and lane coordinates into data or figure metadata. Stop `renderLabels` from rebuilding all labels on every input. Cap or replace the Atlas's permutation search with a greedy order. Make `leaderCrossings` skip `display:none` paths. Remove `window.__plate`. Remove the Instrument's dead code (`listOn`, `trackedTargetEls`, the duplicated `pinTick` and display lines).
19. **Tokens:** import `tokens.css` rather than copying it into `bench.css`. Name the ground token after the decision (`--wall` is not the Archive's name).
20. **Accessibility:** make group headings h2 under the h1. Use a 2 px focus ring at 3:1 contrast. Put the compare button after the dose rail in DOM order (Plate). Give the time slider a log-scale keyboard step (Plate needs about 1000 presses). Test focus tracing with real focus.
21. **Shorten the intro** to about 1.2 s. The Atlas's 300 ms frame shows a detached wedge, so draw outline and fills on one timing.
22. **Upgrade the audit.** Add an alignment check that clusters block edges and fails any edge off a declared line (the Instrument's 300 px offset passed). Add a caption-versus-figure collision test (the Plate's brainstem and caption collision passed). Count only visible leaders. Run the audit on v3 to confirm it fails, as the anti-goal requires.
23. **Minor:** the Instrument's type scale claims 1.27x, but 14 to 17 px is 1.21x. Fix the scale or drop the claim.

## 4. Owner decisions (genuine forks)

1. **Ground.** Keep the atrium charcoal used by all three, or move to the Archive's oxblood room (the D2 entry's room), or use a room colour per drug family. Recommendation: render the oxblood option before deciding. It is the main kinship call.
2. **Mapping.** Numerals matched to the key (Plate) or labelled leaders (Atlas, Instrument). Both leader variants cross the cortex. Recommendation: numerals, with the source nucleus in each group head, and no long leaders.
3. **Second shape code.** Keep circle (relieves) and diamond (can cause) with a one-line legend, or use colour and words only. Ruling 3 favours colour alone. Recommendation: decide after the figure is redrawn.
4. **Figure weight.** The brain as a hero at about 500 to 560 px (Atlas), or as a figure of equal weight with the rose (Plate).
5. **Body in this build.** Ship a simplified schematic now, or cut Body until its figure is redrawn.
6. **Single viewport for drugs with more symptoms.** Quetiapine has 10 symptoms and fills the key's height at 1920. A drug with 15 or more symptoms breaks the single-screen rule. Options: scroll within the key column, group by target, or cap visible rows.
7. **1280x720.** Keep the 22 px key-name floor (the rose and key shrink and rows may hide) or accept 16 to 17 px there.
8. **Trace rules.** Confirm that a petal click holds its target (Instrument), that a Mind/Body switch releases a hold (all three), and that a held target releases when the dose no longer reaches it. These are section 18 items in the spec.
9. **Data.** The hypothalamus source (tuberomammillary nucleus) is unconfirmed. The NET petal uses extended pKi 7.6 without naming norquetiapine. The symptom data is provisional. Confirm before the figure's source groups are locked.

## Caveats

- I viewed the 1920x1080 and 1440x900 renders of all three directions. Other states and the judges' measurements are taken from their reports and were not re-measured. I did not run `shoot.mjs`.
- The Instrument's hypothalamus route (computed stroke none) is not visible in the renders I viewed. Verify it before relying on it.
- The judges' audit numbers conflict in places (the Atlas's leader count, the Instrument's alignment, the Plate's caption collision), so treat the audit as incomplete until item 22 is done.