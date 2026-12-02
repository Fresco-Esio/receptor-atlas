# The bench, v5: reading order

Open `index.html` directly in a browser. It needs no server and no build step.

The v4 Plate it replaced is kept unchanged for comparison in `../archive/final/`, with the other earlier studies (`../archive/README.md`). Both read the same data (`../data/quetiapine.js`; v5 also loads `../data/quetiapine-treats.js`, below), model (`../model.js`), figures (`../figures/brain-grays.js`, `../figures/body-grays.js`) and view metadata (`../bench-meta.js`).

v5 is a desktop web page. The owner ruled on 2026-10-13 that it is not designed for phones. Below 1100 px wide or 700 px high it stacks into a single column that works but has not been designed.

## Layout

The page reads the way the drug works: left to right, top to bottom, cause then effect.

1. **The drug**: the title, one line of instruction with the prototype flag, the Brain/Body switch and the "All regions" option, which also shows the regions with nothing happening (their names alone).
2. **The inputs, in the order they act.**
   - **Dose** comes first. Its rail runs from 0 to 800 mg in 25 mg steps, so the first step after 0 is the lowest starting dose. That dose is the lowest at which any target engages: 25 mg for quetiapine, taken from `role.from` in the data. A brass tick on the rail marks it.
   - **Time since starting** comes second. It uses the model's log axis, from 1 hour to 8 weeks, with the dosing curve and the peak, half-life and steady-state marks above the rail.
   - Each readout sits left of its rail. Its width is measured from its widest value (`sizeReadouts`), so the rails never move as the numbers change. Under the dose readout, "Compare with this dose" pins the dose (below).
3. **Cause, then effect.**
   - **Left:** the rose (what it binds), the key, and the "why" line.
   - **Right:** the figure, with one callout per region joined to its region by a leader. Where there is room the callouts stand in columns beside the figure (the plate, below); otherwise they are placed round it.

The inputs and the plate share one two-column grid (CSS subgrid), so the dose sits over the rose it drives and the time sits over the figure whose symptoms it builds. Brass hairlines divide the page: one across, under the drug and again under the inputs, and one down, between cause and effect. The rose sizes itself to its box with a container query, so it always fits beside its key and the four-line "why" box.

## Behaviour

- **What it treats leads.** In each callout the symptoms the drug relieves come first, at full size and medium weight. What it can cause follows, one type step down with a smaller mark, after a short brass rule; the rule shows only while a relieved symptom shows above it. Nothing is faded: both are in full ink. At rest the "why" line keeps the tally, relief first: "Here it relieves 10 symptoms and can cause 3." The lede says the brain (or the body) shows what it relieves and what it can cause. (Owner, 2026-10-14: the bench read as a side-effect chart; treatment is the headline.)
- **Symptoms show only while they are happening.** A symptom shows when the dose engages one of its targets and the time has reached its onset (`phase` arriving or present). Otherwise it folds away completely. Text is never left faded.
- **The mark** fills from the bottom as the effect builds, measured by area, so an effect 30% built shows 30% of the shape inked. An effect that has just begun shows a 30% fill, so it never reads as an empty outline. The key shows both shapes filled (relieves, can cause) and a half-filled "Building" sample.
- **A region's callout** shows while it holds a symptom that is happening. Every callout, in either layout, is set left with the region's name first, and its leader lands on the name: at the end of the name when it comes from the right, at its start from the left. The name is a step larger than the symptoms, in the display face and full ink, and always shows (owner, 2026-10-14: the symptoms are grouped by structure, so the structure should read first, and right-set text on the left of the figure was distracting).
- **Entrance.** When a callout appears, its leader draws out from the region (520 ms, expo-out), a ring pins the region's node, and the symptom rows unfold once the line has nearly reached them (from 300 ms). When it goes, the rows fold first, then the leader retracts into the region and the pin goes. With reduced motion set, leaders, pins and rows cross-fade instead (160 ms) and the rose does not tween.
- **Tracing.** Hover or focus a symptom, a petal, a rose label or a region to trace it; click to hold the trace, and click again or press Escape to release. A region traces from its name (a button, so it is in the tab order), from its area on the figure, or from its node: its symptoms and every target behind them light, and the "why" line says what it relieves and causes there and through which targets ("Prefrontal cortex: relieves depressed mood and pressured speech; can cause slowed thinking. Through NET, 5-HT2A, M1, H1 and D2.").
  - In a trace, untraced petals turn hollow, untraced circuits and regions go quiet, and untraced leaders drop to brass hairlines, so the traced leader reads as the path from region to symptom. Text is never dimmed.
  - Pointing at something else while a trace is held previews it; moving away returns to the held trace.
  - A held symptom, label or region name is underlined in bone, twice as thick as the brass underline of a hovered one. It carries `aria-pressed="true"`.
  - Holding survives the rails: hold a symptom, then move the dose or the time, and watch when it goes. A click anywhere else releases it.
  - The "why" line gives the reason. A petal's sentence says what that target drives on this figure, then on the other one ("Here: relieves … In the body: can cause …"), so the brain view never claims the body's symptoms.
- **Compare.** "Compare with this dose" pins the dose; the button becomes "Stop comparing". While comparing:
  - the pinned dose shows on the rail as a dashed ring named above it ("300 mg"), and in the rose as dashed petal outlines over the live petals;
  - a symptom shows if it happens at either dose. One happening only at the pinned dose keeps an empty, dashed mark; one happening only at the current dose is ringed. The key's last line says so ("Dashed: only at 300 mg. Ringed: not at 300 mg.");
  - the "why" line says what moving from the pinned dose changes, by kind: "From 50 to 300 mg it also relieves …; can also cause akathisia", or "no longer relieves …; no longer causes …", or that the same symptoms show;
  - each differing row's name tells a screen reader which dose it belongs to.

  The difference is drawn on the marks, not in words beside them, so no callout changes size and nothing moves when comparing starts or stops (a first build tagged each row in words; the wider boxes no longer fitted at 1440 and the layout failed).
- **Intro.** On first load only, and never with reduced motion: the rose's rings, spokes and numbers fade in while the figure's strokes draw (the cortex over 800 ms, the rest 300 ms each in their draw order, as v4 drew them); the engraved sulci fade in as the outlines land, then the circuits and nodes. About 1.3 s in, the petals grow and every leader and callout arrives with its usual entrance. There is no Replay. Until then the "why" line is empty.
- **The "why" line.** When symptoms leave, it says why: "100 mg does not reach D2…", or "not yet, usually from 1 wk". At 0 mg it says nothing is bound. The box holds four lines and never moves the rose. A sentence that would run longer is set in the first shorter form that fits: three names and how many more, then a count, with this figure's symptoms counted first (they are traced on it). `checks/whyfit.json` sets every petal and symptom sentence at five doses, five times and both views (606 sentences) and finds none over four lines from 1280 x 720 up.
- **Keys.** Tab order runs: the view switch, All regions, dose, Compare, time, the rose labels, then each callout's name and symptoms. On the time rail an arrow moves to the next clean time (1, 2, 3, 4, 6, 8, 12 and 18 hours, then whole days, then whole weeks) and Page Up or Page Down to the next labelled tick. On the dose rail an arrow moves 25 mg and Page Up or Page Down 100 mg. Escape releases a held trace.
- **Screen readers.** The rails speak their values ("300 mg a day", "2 weeks after starting"; 0 mg reads "None"). Once a rail has been still for 700 ms, `#say` (a polite live region) says what came and went: "Now showing sleep maintenance. Gone: akathisia." Holding says "Held: sleep onset. Escape releases it."; releasing says "Released." A symptom's or label's own name is its full sentence, so focusing it reads the reason.
- **Controls answer the hand.** A rail's line brightens under the pointer; its thumb grows on hover and grows again, ringed, while dragged. The chosen view carries a bone underline as well as its tint; the other view tints on hover. Interactive text cannot be selected, so a quick hold and release never selects a word.
- **View change.** Switching Brain and Body cross-fades the new figure in (280 ms) and its leaders draw out again.
- **Body view:** the same callout system: a column of organ callouts to the figure's right (head, heart and vessels, gut, metabolism), each name level with its organ where the boxes allow.

## Callout placement

`layout()` in `v5.js` places the callouts; the header comment there gives the full rules. Positions are found once per screen size, so callouts never move while a slider is dragged or a dose is compared. Each box is measured with every symptom shown and its name first. There are two layouts; both set every callout left, name first, with its leader landing on the name.

### The plate: columns beside the figure (where they fit)

From the owner's arrangement in the arrange tool, 2026-10-14 (`../../tools/bench-layout-mind-1557x819.json`), turned into rules so it holds at every size (`plateLayout`, `PLATE`):

- **Columns:** prefrontal cortex, dorsal striatum and nucleus accumbens stand in a column to the brain's left, top to bottom; hypothalamus and amygdala in one to its right. Each column's boxes share one left edge.
- **Rows across the brain:** the right column's names sit level with the left column's: the hypothalamus with the prefrontal cortex, the amygdala with the accumbens.
- **Height:** both columns start level with the top of the brain (8% of the stage down) and spread to the foot of the stage, the first box at the top, the last at the foot, even gaps between.
- **Width:** the brain takes the width between the columns, less a gap each side of 5% of the stage (48 to 96 px), and never more than half the stage, so the plate keeps a margin on wide screens. The whole is centred.
- **Leaders** come in level with the name and stop just short of it: at the end of the name in the left column, at its start in the right. The striatum's leader runs straight then 45 degrees, the hypothalamus's and the amygdala's 45 degrees then straight (the owner's choices); the others take the cheapest route that crosses nothing.
- **Body:** one column to the figure's right. Each box sits with its name level with its organ; where two boxes would meet, the lower moves down, and where the column would pass the foot, the boxes move up together. The figure fills the height and the figure and column are centred together.
- **When it applies:** wherever the figure would come out at least `PLATE[view].min` px wide (440 for the brain, 160 for the body). For the brain that is 1920 x 1080 and up; 1440 and 1600 wide fall back to the placed layout. The body takes its plate from 1440 x 900 up.
- It takes about 5 ms.

### The placed layout (the brain under about 1920 px wide, the body at 1280 x 720)

- **Occupancy:** the figure's silhouette and solid bodies are rasterised into an occupancy grid, and the circuit routes into a second grid.
- **Leader cost:** each box goes where its leader is cheapest. The cost adds up:
  - the leader's length;
  - any sideways offset;
  - each circuit route it crosses;
  - passing near another region's node.

  Leaders never cross each other or run through a box.
- **Sides:** `SIDES` sets the side of each region that its box may use. Prefrontal goes forward, striatum and hypothalamus up, accumbens and amygdala down, body organs to the right.
- **Shape:** every leader is drawn the way an anatomical plate draws one, at 0, 45 and 90 degrees only. It leaves its region on the vertical or the horizontal, turns once (at 45 or 90 degrees) and lands on a short horizontal shoulder level with the region's name. It starts on a ring round the region's node.
- **Bends:** `EXIT` fixes the direction a region's leader leaves in. For now that is only the hypothalamus, which leaves upward for at least `RISE` (40 px) before it turns, so the turn reads as a bend and not a kink.
- **Search:** five placement orders and every figure scale from 100% down to 50% are tried, in two passes (strict sides, then any side).
  - With leaders landing on the names (2026-10-15), 1366 x 768 and 1600 x 900 are laid out by the strict pass, and 1280 x 720 and 1440 x 900 by the second.
  - Each box is measured with its transitions off (a row's padding animates; a measure taken mid-transition read every box too short, so boxes overflowed and leaders landed off their rows, until 2026-10-14). Under 820 px of window height a row is 36 px, not 44, and a region's name is 20 px; under 760 px the name is 18 px, the symptoms' size, as at 1280 x 720 the callouts fit the stage only that way (the names show there only on request).
  - The search is branch and bound: candidate boxes are tried cheapest-bound first, a leader's cost is worked out once per solve and shared by all five orders, and any order, height or scale that can no longer win stops early. The layouts are the same as an exhaustive search.
  - A layout takes about 0.1 s at 1440 px wide and 0.2 s at 1280 px. It runs only on load and after a resize settles.

## Departures from v4 (`../archive/final/`) and the feature spec

| v4 | v5 |
|---|---|
| Dose rail from 25 mg | From 0 mg; the first step is the lowest starting dose |
| Symptom key as a separate column, all rows listed | Callouts on the figure; a symptom shows only while it is happening |
| Numbered groups on the figure, numerals by each node | Leaders from each region to its callout (numerals only in the stacked layout) |
| Key to the right of the figure | On wide screens the brain stands between two columns of callouts, each led by its region's name |
| Source nuclei named on the figure | Not named (the nodes and circuits remain); to be revisited |
| Compare with another dose (pin, ghost petals, two marks per row) | Carried over: a pinned dose on the rail, dashed petals, and marks that say which dose a differing symptom belongs to (dashed: only at the pinned dose; ringed: not at it) |
| Intro draw-on and Replay | The draw-on is carried over, on first load only; no Replay |
| 10 brain symptoms, relieved and caused set alike | 13: three sourced mania items added (`quetiapine-treats.js`); relieved symptoms lead each callout |

## Files

- `index.html`: the page.
- `v5.css`: tokens, an 8 px spacing grid, and five type steps, none under 16 px.
- `v5.js`: the view, the tracing, and callout placement.
- `../data/quetiapine-treats.js`: sourced additions to quetiapine's symptoms, loaded by this page only, so the earlier mockups and `model.test.mjs` stay as they were. Each row carries `src` (PMIDs) and a note. It adds three items from the Young Mania Rating Scale (elevated mood, irritability, pressured speech) through D2, from 4 days to 12 weeks: McIntyre 2007 (PMID 17391773) found quetiapine better than placebo on all 11 items; the D2 attribution is a class inference (Yildiz 2011, PMID 20980991); responders took about 600 mg (Ketter 2007, PMID 17383011). It also adds sources to two v3 rows (psychic anxiety, depressed mood) without changing their values. Anhedonia, negative symptoms and decreased need for sleep were considered and not added: no item-level source was found.
- `arrange.html`, `arrange.js`, `arrange.css`: the arrange tool, a by-eye reference for the layout (the plate above came from it). It is the bench page with handles over the figure and each callout: drag a callout (its leader re-routes at 0, 45 and 90 degrees), drag the figure or its corner dot to move or resize it (Shift carries the callouts with it), arrows nudge, L cycles a leader's shape, H hides the handles (and the grid) for a screenshot. A grid of 8, 16, 24 or 48 px (G toggles it) is measured from the stage's top left, so its lines fall on the exported positions; a drag snaps a callout's top and the edge its text lines up on to the grid (Alt places freely). Leaders land on the region's name, set at the top of each callout, or on the nearest symptom row as the bench does (N switches). "Copy layout", "Download" and "Show JSON" export the positions (px, fractions of the stage, and each box's corner in the figure's viewBox units). A red outline marks a callout that overlaps another or leaves the stage. The arrangement is kept in the browser per view and size, and so are the grid, snapping and leader choices. It changes nothing in the bench itself; where the bench lays out the plate, the tool keeps the plate's left-set callouts and its leaders until something moves. Open it straight from disk, or with `node serve.mjs` (port 4192; the `bench-arrange` entry in `.claude/launch.json`) for browsers that will not load scripts from `file://`.
- `serve.mjs`: a read-only static server for the bench pages.
- `checks/`: step files for `../../tools/shoot.mjs`:
  - `steps.json`: hold, early time, All regions;
  - `steps2.json`: 1 hour, a dose drop, a held petal;
  - `steps3.json`: 0, 25 and 800 mg, and checks that the rails stay put;
  - `body.json`: the body view;
  - `sig.json`: how long a layout takes, with its pass, figure box and every leader's points (diff two runs to prove a change to the search kept the same layouts);
  - `motion.json`: the leaders' exit and entrance, read from computed styles mid-transition (headless screenshots cannot show motion);
  - `rose.json`: the rose box, the rose and the key, to check that the rose fits;
  - `ux.json`: the interaction checks (a hold survives the rails, hover previews over a hold, the spoken summary, Escape, the petal sentence split by figure, the time and dose keys, the view cross-fade);
  - `whyfit.json`: every "why" sentence fits its four lines;
  - `fade.json`: from 0 to 25 mg with All regions on, samples every rose label and region name each 60 ms (none may pop or jump: labels fade, names glide as the rows open);
  - `flank.json`: which layout ran (plate, or the solver's pass), the figure box, and each callout's box, leader end and name size, in both views; run it at several sizes to see where the plate takes over;
  - `region.json`: tracing a region from its area on the figure, its name (held) and its node, Escape, and an organ in the body view;
  - `compare.json`: pinning a dose, moving below and above it, which rows are dashed or ringed, the ghost petals, the "why" sentence, and that no callout moves;
  - `arrange-grid.json`: the arrange tool (run against `arrange.html` through `serve.mjs`): leaders on the names, snapping, Alt, the N, G and H keys, and the export.

  Run them from `docs/superpowers/mockups`, for example:

  ```bash
  node tools/shoot.mjs bench-v4/final-v5/index.html --sizes 1440x900,1366x768 --wait 3000 --out bench-v4/final-v5/shots --audit --steps bench-v4/final-v5/checks/steps3.json
  ```

- `shots/`: working screenshots (not tracked).
- `review/`: the independent UX review of 2026-10-13 (local, not tracked). Nine of its ten findings are fixed; the phone fold is set aside by the ruling above.

## Open after the 2026-10-15 pass

- **The lowest-starting-dose tick has no visible name.** It is named in the dose rail's value text and in the 0 mg sentence, but a sighted reader has to find it. Its `title` never shows, as the tick lets the pointer through to the rail.
- **Arrivals are not explained.** The "why" line says why symptoms leave but not why they arrive; the leader drawing out and the rows unfolding are the only cue.
- **Symptom sentences come from `../model.js`**, shared with v4. "Usually 1 h to 4 h to show" would read better as "usually within 1 to 4 hours"; changing it changes v4 too.
- **The brain's placed layout** (under about 1920 px wide) is the solver's, with the hypothalamus leader running across the top of the brain and the amygdala's round its base. The owner settled the plate by eye; the placed layout has not been reviewed since leaders moved to the names.
- **Treated symptoms still missing:** anhedonia and the other MADRS items (BOLDER I improved 9 of 10 at 600 mg but the abstract does not name them; the full paper or its item analysis would settle it), negative symptoms, decreased need for sleep. The region placement of every row, old and new, is the bench's, not a sourced claim. The v3 rows' dose bands and onsets are still unsourced.
