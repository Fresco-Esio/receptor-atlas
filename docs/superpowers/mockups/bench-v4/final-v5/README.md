# The bench, v5: reading order

Open `index.html` directly in a browser. It needs no server and no build step.

It sits beside `../final/`, the v4 Plate, which is kept unchanged for comparison. Both read the same data (`../data/quetiapine.js`), model (`../model.js`), figures (`../figures/brain-grays.js`, `../figures/body-grays.js`) and view metadata (`../final/bench-meta.js`).

v5 is a desktop web page. The owner ruled on 2026-10-13 that it is not designed for phones. Below 1100 px wide or 700 px high it stacks into a single column that works but has not been designed.

## Layout

The page reads the way the drug works: left to right, top to bottom, cause then effect.

1. **The drug**: the title, one line of instruction with the prototype flag, the Brain/Body switch and the "Region names" option.
2. **The inputs, in the order they act.**
   - **Dose** comes first. Its rail runs from 0 to 800 mg in 25 mg steps, so the first step after 0 is the lowest starting dose. That dose is the lowest at which any target engages: 25 mg for quetiapine, taken from `role.from` in the data. A brass tick on the rail marks it.
   - **Time since starting** comes second. It uses the model's log axis, from 1 hour to 8 weeks, with the dosing curve and the peak, half-life and steady-state marks above the rail.
   - Each readout sits left of its rail. Its width is measured from its widest value (`sizeReadouts`), so the rails never move as the numbers change.
3. **Cause, then effect.**
   - **Left:** the rose (what it binds), the key, and the "why" line.
   - **Right:** the figure, with one callout per region joined to its region by a leader.

## Behaviour

- **Symptoms show only while they are happening.** A symptom shows when the dose engages one of its targets and the time has reached its onset (`phase` arriving or present). Otherwise it folds away completely. Text is never left faded.
- **The mark** fills as the effect builds. An effect that has just begun shows a 30% fill, so it never reads as an empty outline. The key shows both shapes filled (relieves, can cause) and a half-filled "Building" sample.
- **A region's callout** shows while it holds a symptom that is happening. Its name shows while the region is traced, or always with "Region names" on.
- **Tracing.** Hover or focus a symptom, a petal or a rose label to trace it; click to hold the trace, and click again or press Escape to release.
  - In a trace, untraced petals turn hollow and untraced circuits and regions go quiet.
  - The "why" line gives the reason. A petal's sentence names the symptoms that target drives here.
- **The "why" line.** When symptoms leave, it says why: "100 mg does not reach D2…", or "not yet, usually from 1 wk". At 0 mg it says nothing is bound.
- **Screen readers** hear the "why" sentence only when a trace is held (`#say`), not on every hover.
- **Body view:** the same callout system, with organ callouts to the right of the figure.

## Callout placement

`layout()` in `v5.js` places the callouts; the header comment there gives the full rules. In outline:

- Positions are found once per screen size, so callouts never move while a slider is dragged.
- **Occupancy:** the figure's silhouette and solid bodies are rasterised into an occupancy grid, and the circuit routes into a second grid.
- **Leader cost:** each box goes where its leader is cheapest. The cost adds up:
  - the leader's length;
  - any sideways offset;
  - each circuit route it crosses;
  - passing near another region's node.

  Leaders never cross each other or run through a box.
- **Sides:** `SIDES` sets the side of each region that its box may use. Prefrontal goes forward, striatum and hypothalamus up, accumbens and amygdala down, body organs to the right.
- **Bends:** `ELBOW` lists the regions whose leader bends. For now that is only the hypothalamus. Its leader rises from the region and turns across to its box, so it stays off the circuits.
- **Search:** five placement orders and every figure scale from 100% down to 50% are tried, in three passes of decreasing strictness.
  - Every desktop size from 1280 x 720 to 2560 x 1440 is laid out by the strict pass.
  - A layout takes 0.2 to 0.4 s and runs only on load and after a resize settles.

## Departures from v4 (`../final/`) and the feature spec

| v4 | v5 |
|---|---|
| Dose rail from 25 mg | From 0 mg; the first step is the lowest starting dose |
| Symptom key as a separate column, all rows listed | Callouts on the figure; a symptom shows only while it is happening |
| Numbered groups on the figure, numerals by each node | Leaders from each region to its callout (numerals only in the stacked layout) |
| Source nuclei named on the figure | Not named (the nodes and circuits remain); to be revisited |
| Compare with another dose (pin, ghost petals) | Not carried over yet |
| Intro draw-on and Replay | Not carried over |

## Files

- `index.html`: the page.
- `v5.css`: tokens, an 8 px spacing grid, and five type steps, none under 16 px.
- `v5.js`: the view, the tracing, and callout placement.
- `checks/`: step files for `../../tools/shoot.mjs`:
  - `steps.json`: hold, early time, names;
  - `steps2.json`: 1 hour, a dose drop, a held petal;
  - `steps3.json`: 0, 25 and 800 mg, and checks that the rails stay put;
  - `body.json`: the body view;
  - `dbg.json`: which pass placed the callouts;
  - `dbg2.json`: how long a layout takes.

  Run them from `docs/superpowers/mockups`, for example:

  ```bash
  node tools/shoot.mjs bench-v4/final-v5/index.html --sizes 1440x900,1366x768 --wait 3000 --out bench-v4/final-v5/shots --audit --steps bench-v4/final-v5/checks/steps3.json
  ```

- `review/`: the independent UX review of 2026-10-13. Nine of its ten findings are fixed; the phone fold is set aside by the ruling above.
- `shots/`: working screenshots.
