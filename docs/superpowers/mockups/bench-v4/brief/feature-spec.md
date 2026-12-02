# Medication bench: behaviour to preserve in v4

Source of truth for behaviour: `medication-bench-v3.html` (read and captured on 2026-10-12). This spec describes what the bench does, not how it looks. Look, layout, colour values, fonts and figure geometry are free to change.

On 2026-10-14 the v4 pages (final, instrument, plate, atlas) and the v3 diagnosis were moved to `bench-v4/archive/`, and `final/bench-meta.js` to `bench-v4/bench-meta.js`. Paths below that name `final/` and the other studies are as they were when written; read them under `archive/`.

Data and maths live in `bench-v4/data/quetiapine.js` and `bench-v4/model.js`. Every number and sentence below is reproduced by `bench-v4/model.test.mjs`, which checks the model against values captured from v3's own functions and rendered DOM.

## 0. What the bench is for

A trainee picks a medication (pilot: quetiapine), sets a daily dose and a time since starting, and sees four things at once:

1. Which receptor and transporter targets the dose engages, and how strongly (the rose).
2. Which specific symptoms (rating-scale items, never disorders) the drug relieves or can cause, and whether each has built yet at this time.
3. Where those effects live: brain regions fed by source nuclei, or body organs (Body is secondary).
4. How much drug is in the body over time (the track).

A second dose can be pinned to compare against the current one.

## 1. State and readouts

- State: `dose` (default 300 mg a day), `t` (hours since starting, default 336 = 2 weeks), `view` (`mind` by default, or `body`), `pin` (null, or the pinned dose).
- Dose readout: "300 mg a day". The unit is part of the readout.
- Time readout: "N hour(s) in", "N day(s) in" or "N week(s) in". Under 24 h it counts hours (rounded); from 24 h to under 168 h it counts days (rounded); from 168 h it counts whole weeks (floored). Singular at 1. One formatter (model.js timeParts) gives the readout, the slider's aria text, the compare header and every sentence their number and unit (round 4; a time under a week that rounds to 7 days reads "1 week").
- The title is the drug name ("Quetiapine").
- A small note in the header reads "Prototype: symptom data provisional" and stays visible.

## 2. Dose control

- A range input from 25 to 800 mg, step 25, default 300. Accessible name "Daily dose". Its value text is "300 mg a day".
- Ticks at 25, 200, 400, 600 and 800, placed linearly by dose.
- Each input event updates the dose readout, the rose (tweened, see 4), every symptom state, mark and anchor, the track height, and the leader lines.

## 3. Time control and track

- A range input over an integer 0..1000 on a log axis: 0 is 1 hour, 1000 is 8 weeks (1344 h). Default value 808 (2 weeks). Accessible name "Time since starting". Its value text is "2 weeks after starting".
- Time is set as hours = 10^(value/1000 × log10(1344)). Each input event updates symptom states, marks, anchors and the track. It does not re-tween the rose.
- Ticks: "1 hour" (left edge), "1 day", "1 week" and "8 weeks" (right edge), at their log positions.
- The track draws the drug's concentration curve from 1 hour up to the current time only. The curve is a one-compartment model with first-order absorption (rate 1.6 per hour), elimination at a 5 h half-life, and a dose every 24 h. Its height is the curve divided by its maximum over 1 h to 8 weeks, times dose/800. So the curve grows with the dose.
- Three dashed markers sit on the track with labels: "peak 1.2 h" (Tmax), "half-life 5 h", and "steady state 1 d" (24 h). Provenance is in the data file (Winter 2008, PMID 18294091).

## 4. The rose (targets)

Layout and weight
- One slot per target (16 in all), laid out clockwise from 12 o'clock in the data's target order. A slot's width is weighted: 1 if the drug has a role at the target or a pKi above 5; 0.3 if it has a pKi but no role; 0.12 if it has no pKi.
- Each target's axis label sits at its slot's centre, outside the rose. Its opacity is clamped to (slot width in degrees − 6) / 8, so narrow slots fade out.
- Rings at pKi 6, 7, 8 and 9 (labelled "6", "7", "8", "9 pKi"), plus rings at the floor (pKi 5) and the outer edge (pKi 9.8). Spokes mark each slot's trailing edge. Rings and spokes are the instrument and stay the same for every drug.

Engagement and petals
- Engagement for a target with a role: 0 below the role's `from` dose; otherwise 0.35 + 0.65 × min(1, (dose − from) / (full − from)). It jumps to 0.35 at `from` and reaches 1 at `full`.
- Petal length fraction = petalV(pKi) × engagement, where petalV maps pKi 5 to 0.075 and rises linearly to 1 at pKi 9.8. NET uses an `ext` pKi of 7.6 for length: norquetiapine's pKi (round 4). Its target sentence names norquetiapine and that value, and gives quetiapine's own pKi after it (section 8).
- A petal is drawn only when engagement is above 0.004. Targets the dose does not reach have no petal and no outline.
- A petal fills 86% of its slot's angle. Its colour is its action (see the key below).

Tween
- A dose change tweens every petal from its current length to the new goal over 420 ms, with a cubic ease-out (1 − (1 − x)³). The petals move together, with no stagger.
- A new change during a tween starts from where the petals are now. A settle timer ends the tween at 420 + 200 ms, in case animation frames stop.
- A time change does not tween the rose.

Compare ghosts
- With a pin set, each target engaged at the pinned dose gets a dashed outline wedge at the pinned length. The ghosts draw on top of the live petals. They do not tween and tracing does not dim them.

Labels and the key line
- An axis label is engaged when its target is reached at the current dose. Engaged labels are brighter and have the pointer cursor. Their accessible name is the target sentence (section 8). Only an engaged label whose opacity is above 0.2 is focusable (tab index 0, role button); pointer hover and click work on any engaged label. Engagement applies at once, not after the tween.
- The rose key is one line: "Petal length is binding strength", then one swatch and verb per action the drug uses, in the order its roles are written. Quetiapine: "blocks", "partially activates", "blocks reuptake". The verb drops the trailing "at".
- The rose group has an accessible description: "Targets engaged at this dose. A petal appears for each, growing with the dose up to its binding strength; colour is the action."

## 5. The brain (Mind view)

- A sagittal outline, drawn on when it appears, with one circuit per brain region: prefrontal cortex (from the locus coeruleus), dorsal striatum (substantia nigra), nucleus accumbens (VTA), amygdala (raphe), and hypothalamus. The hypothalamus now has a source, the tuberomammillary nucleus, added in v4 (v3 had none; confirm before it is treated as sourced).
- Each source nucleus is a node labelled with its short name (LC, SN, VTA, raphe, TMN). The full name is in the accessible name and the detail line. Source labels are shown after the arrival sequence, lit or not, at fixed spots found by a clearance search over every drawn stroke, and take full ink (text never fades; section 19). The hypothalamus has a source node in v4, which v3 did not. Owner to confirm the short names against "labelled with its name" above.
- A region is lit when at least one of its symptoms is engaged at the current dose (phase is not "off"). Time does not light it. A lit circuit takes the colour of the first such symptom's action, and carries a flowing treatment and a pulsing node. An unlit circuit shows only its base path.

## 6. The body (Body view)

- A silhouette with four organ anchors: head, heart and vessels, gut, and metabolism. Organ ids are the stable anchors (`data-organ` on the figure).
- The same lit rule applies, using body symptoms. Colour follows the same action rule.
- Body shares the rose, dose, time, track and compare controls with Mind. It is the secondary view.

## 7. The symptom key

Groups and order
- One group per anchor (region or organ), headed by the anchor's label ("prefrontal cortex", "heart and vessels"). Only anchors that have symptoms appear.
- v3 orders groups by where each anchor sits on the figure, top to bottom (Mind: prefrontal, striatum, accumbens, hypothalamus, amygdala; Body: head, heart, metabolism, gut). The redesign may choose a different order, but the order must be stated by the design.
- A group collapses (its height goes to 0 and it fades) when every symptom in it is "gone". It reappears when one of them returns.

Rows
- One row per symptom: a mark, the name, and the list of target labels (joined with " · "). The target list shows only while the row is hovered, focused or held (section 10).
- The mark is a circle for a symptom the drug relieves, and a diamond for one it can cause. Its fill rises from the bottom in proportion to how far the effect has built (see Build, below). Its outline and fill take the row's action colour while the symptom is arriving or present. Its outline is faint while the symptom is pending. When the phase is off the mark is absent: no outline and no fill.
- Build: 0 before on[0] hours; between on[0] and on[1] it rises on a log scale, (ln t − ln on[0]) / (ln on[1] − ln on[0]); 1 at and after on[1].
- Row colour: the action of the first target that produces the symptom and is engaged at the current dose. For a row that is only shown at the pinned dose, the pinned dose's action.

Row states, decided from the current dose, time and pin
- present: active at the current dose and time has reached on[1].
- arriving: active at the current dose and time is between on[0] and on[1].
- pending: active at the current dose and time is before on[0].
- gone: not active at the current dose and not active at the pinned dose (or no pin). The row collapses out of the list, cannot be focused, and ignores the pointer.
- only-pin: not active at the current dose but active at the pinned dose (compare mode only). Shown in the pinned column.
- A row's state never depends on the other dose except through only-pin.

Compare layout
- When a pin is set, each row gets a second mark for the pinned dose's state, and the key gets column headers: the pinned dose (a number), the current dose (a number), and "mg a day, <time> in".

Legend
- One line that explains the marks: circle = relieves, diamond = can cause.

## 8. Sentences

Each sentence has one form. Markup (the bold label) is kept in the detail line and stripped for accessible names.

- Target, engaged (detail line and accessible name for the label): `<label>: quetiapine <verb> it[, mostly through norquetiapine]. Binding pKi <pKi to 1 dp>.` Example: "H1: quetiapine blocks it. Binding pKi 8.1." The detail line shows the label in bold and the same text after its colon. Verbs: "blocks", "partially activates", "blocks its reuptake" (the reuptake target sentence; symptom sentences keep "blocks reuptake at <target>"), "activates".
- Symptom, active: `<label>: relieved|can be caused because quetiapine <verb> <target>[ and <verb> <target>]. Usually <on[0]> to <on[1]> to show.` Example: "Sleep onset: relieved because quetiapine blocks H1. Usually 1 h to 4 h to show." Span format: under 24 h "N h"; under 168 h "N d"; from 168 h "N wk".
- Symptom, not active at the current dose: `<label>: not at <dose> mg a day. Needs <target> or <target>.` Example: "Depressed mood: not at 25 mg a day. Needs NET or 5-HT2A." Used for the accessible name of a gone row.
- Compare, when exactly one of the two doses activates the symptom: `<label>: at <X> mg, not at <Y> mg, <time> after starting. <Relieved|Can be caused> because ...` where X is the dose that activates it. Example: "Dizziness on standing: at 50 mg, not at 25 mg, 1 hour after starting. Can be caused because quetiapine blocks α1. Usually 1 h to 6 h to show." The time is the current time in the same format as the time readout, using the longer form ("1 hour", "2 hours", "1 day", "3 days", "1 week", "2 weeks").
- Time in the sentences uses the longer format (fmtTime). Thresholds use the short format (fmtSpan).

## 9. Detail line

- One status line under the key (or under the body key in Body view), announced politely. It shows the current trace's sentence (section 8), or nothing when nothing is traced.
- It reserves room for three lines (round 4) so the layout does not jump when it fills. It is a band along the plate's bottom line, from the instrument line to the right edge, and its text hangs from that line. The two-line reserve did not fit the longest held sentence with its Body note (about 190 characters).

## 10. Tracing: hover, focus, hold

What can be traced
- An engaged target: its axis label, and its petal.
- Any symptom row that is not gone.
- Anything else traces nothing.

Hover and focus (transient)
- Pointer over a traceable element traces it. Pointer over anything else clears the trace (this includes sliders and buttons).
- Keyboard focus on a traceable element traces it. Focus on anything else clears the trace.

What a trace does
- Target trace: keeps that target's petal and label lit. The other petals become hollow brass outlines; the other labels stay at full ink. Keeps the symptom rows the target produces and shows their target lists; the other rows stay at full ink and are marked as not traced. Keeps the regions and organs of those rows in colour; the rest of the figure turns to outlines (circuits, nodes, regions and organs keep their outline and lose their colour; leaders keep their line). The detail line shows the target sentence.
- Symptom trace: keeps its row (shows its target list); the other rows are marked as not traced. Keeps its listed targets lit on the rose and makes the rest hollow outlines. Keeps its region or organ in colour and the rest as outlines. The detail line shows its sentence.
- A target the dose does not reach traces nothing: no marking, and the detail line is empty.

Hold (sticky)
- Clicking or tapping a traceable label or row, or pressing Enter or Space on a focused one, holds the trace. The held item gets a distinct mark (an underline on a row, a brass label), and aria-pressed becomes "true".
- While held, hover and focus do not change the trace.
- The hold survives every re-render. After each render the held item is traced again. A held symptom row or target is released by a render when it has become gone (the dose or the time no longer reaches it). The detail line then says so in one line: "Released: this dose does not reach <label>." or "Released: <label> is no longer active at this dose and time." (section 18, item 2).
- Clicking the held item again releases the hold and clears the trace.
- Clicking anywhere that is not a button, an input or a traceable item releases the hold and clears the trace. Clicking a control (a slider or a button) does not release it.
- Escape releases the hold, blurs the focused element, and clears the trace.
- Clicking a petal does not hold its target. It only releases an existing hold (petals are not traceable for holding).
- During the arrival sequence (section 13), hover, focus and click tracing are all ignored.

## 11. Compare with another dose (pin)

- A link-style button: "Compare with another dose" (aria-pressed false). Clicking it pins the current dose. The label becomes "Clear <pin> mg" and aria-pressed becomes true. Clicking it again clears the pin.
- While pinned, the current dose can change freely and the pin stays fixed. The pinned dose is marked on the dose rail with a vertical tick.
- Compare-only rows and the second mark column appear as in section 7. Ghost petals appear as in section 4.
- Compare sentences appear as in section 8.
- The pin is not saved between visits.

## 12. Mind and Body

- A two-option segmented control, Mind or Body, default Mind. The chosen option has aria-pressed true.
- Switching hides the other figure and key. It clears the current trace. It does not release a hold; the next render traces the held item again in the new view's detail line. Round 3 keeps the hold across the switch; owner to confirm (section 18, item 3).
- Dose, time, rose, track and compare controls are shared and unchanged by the switch.
- Leader lines run from each visible group's anatomical node to the group's heading, along a bus to the right of the figure. They are recomputed on every render and for 700 ms after one, so they follow the collapse and expansion transitions. They are hidden at narrow widths.

## 13. Arrival sequence (on load, and on Replay)

Runs once after the page's fonts are ready, and again on Replay. Times are from the start of the sequence.

1. The title's letter-spacing settles from wide to normal (1100 ms).
2. The rose's rings scale in from 15% with opacity (900 ms, 70 ms apart). The four pKi tick labels fade in (500 ms, from 500 ms, 60 ms apart). Spokes draw on (500 ms, from 300 ms, 45 ms apart). Target labels fade in (500 ms, from 420 ms, 45 ms apart).
3. The brain outline draws on (1500 ms, from 150 ms, 180 ms apart). The circuit base paths fade in (600 ms, from 1000 ms, 90 ms apart).
4. The two sliders' rails draw in (1100 ms, from 250 ms, 150 ms apart). The tick labels, track labels, readouts and the compare button fade in (700 ms, from 700 ms).
5. Until step 7 the key column, leader lines, the header controls and the source labels are invisible.
6. At 1500 ms the state is rendered with the rose at zero, and the rose tweens to the current dose over 900 ms, with 40 ms between petals.
7. Leader lines are drawn. The key column and header controls fade in (700 ms). Key groups rise 6 px and fade in, 110 ms apart (700 ms each). Leader lines draw on (800 ms, 110 ms apart). Tracing is enabled.

Known v3 defect (reproduced with the shoot tool, 2026-10-12: `bench-v4/parity/probe/dose-during-intro.result.json`): a dose change while step 6's rose tween is running cancels the tween's promise. Step 7 never runs. The key column stays at opacity 0, the leaders never appear, and tracing stays disabled until Replay. A dose change before step 6 is harmless. The redesign must not inherit this: the reveal of step 7 must not depend on a promise that a new tween can cancel.

## 14. Replay

- A link-style "Replay" control in the header re-runs the arrival sequence from zero, for the current state (dose, time and pin unchanged). It clears any trace first.

## 15. Reduced motion

- v3 reads the reduced-motion preference once, at load.
- When it is set: there is no arrival sequence (the final state appears at once); petals take their goal length at once (no tween); figures and leaders do not draw on; all transitions and the flow and pulse treatments on lit circuits stop.
- State, sentences and tracing work exactly as without it.

## 16. Accessibility and keyboard

- The dose and time controls are native range inputs with accessible names. Their value text updates on every change ("300 mg a day"; "2 weeks after starting").
- Each row: role button, tab index 0 (−1 when gone), aria-pressed "false" or "true" (held), and an accessible name equal to the plain symptom sentence, updated every render.
- Each engaged target label with visible opacity: role button, tab index 0, accessible name equal to the target sentence. The mark glyphs, the leader lines and the track drawing are hidden from assistive technology.
- The rose is a labelled group. The brain and body figures are labelled images. The detail line is a polite status region.
- Mind, Body and the compare button are toggles with aria-pressed.
- Focus is shown with a visible outline. A focused target label changes colour.
- Tab order: Mind, Body, Replay, the engaged target labels, the dose slider, the compare button, the key rows, then the time slider.
- Arrow keys move the dose slider by 25 mg. On the time slider each arrow key moves one step, a thousandth of the log range (about 0.7% of the time at that point); page keys move a tenth of the range. The redesign may improve this, but it must stay keyboard operable.
- Enter and Space hold a focused item, and Escape releases it (section 10).

## 17. Responsive behaviour

- At 1100 px and narrower the layout stacks into one column: the rose and its controls first, then the figure and key, then the time control. The header wraps and the provisional note sits on its own line. Leader lines are hidden and the figure is not height-capped.
- Phones (375 px wide) may scroll. The owner's brief asks for a single viewport on desktop, which is a layout requirement for the redesign and not a v3 behaviour.

## 18. Known v3 issues: fix, do not carry over

1. Arrival hang (section 13). The key column and tracing can stay disabled until Replay.
2. A held target that the dose no longer reaches stays marked held and traces nothing until it is released. Round 3 releases it on the render that finds it gone, with a one-line note in the detail line (section 10); released symptoms are handled the same way. Owner to confirm.
3. A Mind or Body switch keeps the hold (section 12). v3 is probably unintended here. Round 3 keeps the hold across the switch as a decision for owner confirmation; the alternative is to release it on switch.
4. Clicking a petal releases a held trace and does not hold anything (section 10). Clicking its target label holds it.
5. Unengaged target labels are dimmed to a faded tone, and pending and only-pin rows use faded names. The owner's ruling is that inactive things are shown by design (absence, an empty outline), never by faded-but-present text. Round 3 applies this: text never fades, and inactive petals, circuits, regions and organs take a hollow outline. Owner to confirm the approach for each case.

## 19. Owner rulings that bind behaviour

- Drug first: the medication is the front door. The axis runs medication, to targets, to specific symptoms. Psychiatric symptoms are the emphasis; the body is secondary.
- No eyebrow headings: no small uppercase or mono labels stacked above sections. Readouts carry their own units.
- Colour means "it is happening". Inactive things are shown by absence or an empty outline, not by words or faded text.
- Symptoms are specific items. There are no threshold-dose labels. The rose draws only engaged petals. Petals grow with dose and tween smoothly over 420 ms, cubic.
- The intro is short. Only the instruments that are the same for every drug draw in: the rose frame, the figure and the sliders. No taglines and no narration.
- Text is large and readable at arm's length.
- Interaction already settled: hover or focus traces; click, tap, Enter or Space holds; Escape or clicking empty space releases; "Compare with another dose" pins a dose, shows ghost petals on top of live petals and twin marks per symptom, and the compare text names the time point; one line of rose key; sliders carry aria-valuetext; reduced motion is respected; a small "provisional data" flag.

- Text never fades (round 3): traced-away labels, rows and names keep full ink; inactive things take a hollow outline or absence (section 10). Owner to confirm the trace values.
- Ground (round 4, superseded round 3): the wall is the drug's class room (antipsychotic oxblood by default; see section 20). Ground (round 3, for the record): the page offered two walls. atrium is the default (the data-contrast choice); oxblood (?ground=oxblood) is the kinship choice. The owner chooses one. The lit prefrontal tint (oklch 78% 0.12 250) composites at 2.09:1 on atrium (34%) and 2.30:1 on oxblood (40%), both above 2:1.

## 20. Round 4 decisions (judges' round 3 items)

- Ground by class (owner): the wall is the Archive room for the drug's class (bench-meta.js ground.byClass): antipsychotic oxblood, antidepressant cobalt, anxiolytic and hypnotic verdigris, stimulant umber, other celestial. ?ground=<room> overrides for review; atrium stays available. Every ink, text colour and action colour clears 4.5:1 (text) or 3:1 (marks) on each wall. Lit region tints composite at 3:1 or better at --fig-tint 42%.
- Held sentence: a three-line band on the plate's bottom line, from the instrument line to the right edge (section 9). The key groups stop above it. The compare header sits in the band above the top line, so the top line holds the figure, the rose and the first group in every state.
- Time readout: its top edge is the base line (a declared grid line) in column K, above the track. Its number, unit, aria text and compare header come from timeParts (section 1).
- NET petal and sentence agree (section 4 and 8).
- Source labels: two modes behind bench-meta.js sourceLabels. 'short' keeps LC, SN, VTA, raphe and TMN always shown; 'hover' shows a label only while its region is traced or held, and the detail line names the nucleus ("Source: LC."). Not yet chosen by the owner. ?srclabels=short|hover renders either.
- Traces: non-traced rows keep their names and take an outline mark (section 10). Pinned-only targets are named with a dashed underline, so every dashed ghost petal has a name (section 4). Spokes are drawn for all 16 slots (section 4).
- Source nuclei are hollow brass outlines, never the action colour; the region node at the circuit's end is the only red in a lit circuit.
- Stacking breakpoint: 1100 px in CSS and JavaScript (section 17).
- Open, for the integrator: the source labels SN and TMN still cross figure strokes in short mode; numeral 4 crosses the LC-SN circuit; the brain silhouette and body organ outlines are being redrawn in the figure files; the body organ lit wash (20%) is under 3:1 and its outline carries the meaning; the leader lines (sections 12 and 13) are not built. The flow on lit circuits and the pulse on lit nodes (section 5) are built, and stop under reduced motion. Captions stay in sentence case, not the Archive's tracked caps: section 19 bars eyebrow labels.

## Round 5: judges' round-1 findings applied

Recorded in round 5 against the round-4 build. Each item names the file it touched. The owner decisions at the end are still open.

### Built or changed
- Leader lines (sections 12 and 13, step 7) are built. An overlay on the plate (final/index.html #leaders, drawn by drawLeaders in final/bench.js) runs one line per visible group: from its node, along a bus in the figure-instrument gutter, through the corridor above the rose, down the instrument-key gutter, and into the group's number. The lines are recomputed on every render and for 700 ms after it. They are hidden when the page stacks.
- Source labels (section 5 and spec 5): the default is 'short' (bench-meta.js sourceLabels). A name is drawn only where the band's slot table has one; elsewhere it is named in the detail line. 'hover' remains available (?srclabels=hover).
- Intro (section 13). Staging decision: the key and the rose frame show from the first frame. Only the figure's strokes (45 ms steps), the rose frame (120 ms) and the rails (360 ms) are staged. The intro ends at 1.2 s, the timer in final/bench.js. Steps 5 to 7 of the spec's sequence are simplified to this.
- Text floor is 16 px at every size (was 14 px at the small sizes). Numerals, legend and captions take the same floor.
- Accent (spec 20 and the oxblood wall). On oxblood, the action colour is the Archive's own --vermilion token, not the lifted coral. A lit circuit node is neutral bone, and a source nucleus is always a hollow outline. The warm marks are now the rose petals and the key marks only.
- Ring numbers of the rose are bare digits on a wall-coloured knockout, and the unit 'pKi' is written once above the outer ring.
- Credits: on a short screen the figure's credit is the short form (bench-meta.js creditShort), so it sits on one line. The artist's name is never broken across lines (a non-breaking space), and 'Source:' stays with its nucleus in the detail line.
- Hover trace: a pointer that leaves the page clears a hover trace (spec 10).
- Replay: the dose ticks sit under the rail, not inside it, and the rail's intro draw acts on its 1 px track. The thumb fades in.
- Phones (below 600 px): a group numeral sits at the content edge (x 16), and a long source wraps under its name.
- Body view: the key uses the same group gap as the Mind key. Group numbers follow the figure (bodyOrder: head, heart, gut, metabolism).
- Brain figure (figures/brain-grays.js): heavy tapered bands are centrelines, one-weight strokes; every sulcus is refitted (fitcurve sigma 2); sub-3 px ticks are removed; the floating marks (r-chiasm, f-path109, f-path117, f-path171) are removed; the prefrontal zone overshoots the outline and is clipped to it; the brainstem's right edge bulges; the unused LABEL_SLOTS are removed.
- Body figure (figures/body-grays.js): legs run to the feet; the gut is a closed colon frame; the liver and stomach are refitted; lit organs take a brass tint.
- Numerals: the prefrontal tint is lighter (--fig-tint-pfc 30%). Head and heart numerals sit off their organs' tints. At 1280x720, numeral 3 sits 13 px under its node and numeral 5 sits to the left of its node.
- Regeneration: figures/trace/round5 holds brain-round5.mjs and body-round5.mjs, the round-4 inputs, and load.mjs. Running them rebuilds the two figure files.

### Owner decisions still open
- Ground. Oxblood stays the antipsychotic default. Cobalt and verdigris are for review only.
- Numeral 1 (prefrontal) sits on the lightened prefrontal tint at every desktop size. It is accepted as naming the region it sits in.
- Stacking breakpoint is 1280 px (section 17 says 1100). Confirm.
- Leader lines pass under numeral 4 and under LC (1920) or SN (1440, 1366). The four group numbers in the key are clear of the lines. Numerals keep their halo, so the crossing reads, but it is not clean.

### Known gaps, not fixed in round 5
- The prefrontal posterior edge is still a diagonal, not a sulcus.
- The rose ring labels 6, 8 and 9 still sit on their rings. They have a knockout, which the audit does not count as clear.
- The dose block is not aligned to a declared grid line. The held band takes the plate's bottom line in the instrument and key columns, so the dose block cannot reach it.
- The rose petals' outer edges are arcs already (wedge() uses SVG arc commands). Each petal spans about 19 degrees, so the sagitta is 1 to 2 px. Widening the petals would remove the gaps between them.
- final/shots kept about 257 stale PNGs (pruned 2026-10-14 with the other untracked output).
- brain-grays.preview.html and body-grays.preview.html read the removed or unused labelSlots. They no longer draw the slots. The bench does not use them.

## v5 (final-v5/, 2026-10-13): departures from this spec

`final-v5/` is a new page for the reading-order layout. It reads the same data and model, and leaves `final/` as it is. The full account is in `final-v5/README.md`. These are the points where it departs from the sections above:

- **Section 2:** the dose rail runs from 0 to 800 mg, step 25. The first step after 0 is the drug's lowest starting dose (the lowest `role.from`, 25 mg for quetiapine), marked on the rail. Ticks are at 0, 200, 400, 600 and 800. At 0 mg nothing is bound, and the page says so. The model's own range (`K.doseMin` 25) is unchanged, because `model.test.mjs` checks it against v3. v5 computes its own rail fraction.
- **Sections 5 and 7:** the symptom key is gone. Each region has a callout on the figure, joined by a leader, that lists its symptoms. A symptom is shown only while it is happening (phase arriving or present), and folds away otherwise. Pending rows are not shown. The "why" line says what left and why: the dose does not reach its targets, or it is not yet its onset.
- **Section 5:** the numerals and the source-nucleus names are not drawn. A region's name heads its callout, a step larger than the symptoms, always shown, and takes the leader (2026-10-15). On wide screens the brain stands between two columns of callouts. The "All regions" option also shows the regions with nothing happening. A region traces from its name, its area on the figure or its node.
- **Sections 11, 13 and 14:** compare is carried over in a new form (a pinned dose on the rail, dashed petals, and dashed or ringed marks on the symptoms that differ; see `final-v5/README.md`). The arrival draws the figure in on first load only; there is no Replay.
- **Section 16:** the "why" line is not a live region. A separate polite live region says what came and went once a rail has been still for 700 ms, and what was held or released (2026-10-14).
- **Section 17:** v5 is a desktop page. Below 1100 x 700 it stacks into a single column that works but has not been designed (owner, 2026-10-13).
