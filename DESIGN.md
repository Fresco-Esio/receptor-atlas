---
name: Receptor Atlas
description: A dark, warm-walled reference for neuroreceptor pharmacology, drawn in engraved line over near-black, with archival type and plain names.
colors:
  wall-atrium: "oklch(17% 0.012 75)"
  wall-panel: "oklch(20% 0.013 75)"
  wall-recess: "oklch(14% 0.011 75)"
  wall-normal: "oklch(18% 0.030 158)"
  wall-over: "oklch(23% 0.060 28)"
  wall-under: "oklch(18% 0.045 255)"
  bone: "oklch(93% 0.012 85)"
  bone-dim: "oklch(72% 0.015 85)"
  bone-faint: "oklch(63% 0.013 85)"
  vermilion: "oklch(62% 0.19 35)"
  brass: "oklch(70% 0.055 80)"
  state-normal: "oklch(78% 0.085 158)"
  state-over: "oklch(66% 0.185 38)"
  state-under: "oklch(72% 0.10 245)"
  bone-read: "oklch(86% 0.013 85)"
  brass-line: "oklch(70% 0.055 80 / 0.28)"
  brass-faint: "oklch(70% 0.055 80 / 0.14)"
  wall-vault: "oklch(14% 0.01 75)"
  action-agonist: "{colors.state-normal}"
  action-partial: "{colors.brass}"
  action-antagonist: "{colors.state-over}"
  action-reuptake-inhibitor: "{colors.state-under}"
typography:
  display:
    fontFamily: "Marcellus, serif"
    fontSize: "clamp(1.7rem, 3.6vw, 2.6rem)"
    fontWeight: 400
    lineHeight: 1.05
    letterSpacing: "0.04em"
  title:
    fontFamily: "Marcellus, serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.25
    letterSpacing: "0.03em"
  body:
    fontFamily: "Schibsted Grotesk, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: "normal"
  label:
    fontFamily: "Fragment Mono, monospace"
    fontSize: "0.6875rem"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0.14em"
rounded:
  sm: "2px"
  md: "3px"
spacing:
  2xs: "0.25rem"
  xs: "0.5rem"
  sm: "0.75rem"
  md: "1rem"
  lg: "1.5rem"
  xl: "2rem"
  2xl: "3rem"
components:
  button-segmented:
    backgroundColor: "{colors.wall-recess}"
    textColor: "{colors.bone-faint}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "0.6rem 0.95rem"
  button-segmented-active:
    backgroundColor: "{colors.wall-recess}"
    textColor: "{colors.bone}"
  sim-button-active:
    backgroundColor: "{colors.state-normal}"
    textColor: "{colors.wall-recess}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "0.62rem 0.95rem"
  tag-agonist:
    backgroundColor: "{colors.wall-recess}"
    textColor: "{colors.state-normal}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "0.3rem 0.5rem"
  tag-antagonist:
    backgroundColor: "{colors.wall-recess}"
    textColor: "{colors.state-over}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "0.3rem 0.5rem"
  specimen-row:
    backgroundColor: "{colors.wall-atrium}"
    textColor: "{colors.bone-dim}"
    typography: "{typography.title}"
    padding: "0.62rem 0.4rem"
---

# Design System: Receptor Atlas

## 1. Overview

**Creative North Star: engraved, lit, and plain-spoken.**

The site is two kinds of page, a receptor and a medication, behind one front page. The
walls are near-black and warm; each receptor is an engraved line figure and each
medication is a drawn plate of what it binds. The voice is clinically precise and the
names are plain: receptor, medication, "Block it", "In excess". The look comes from the
museum (archival type, brass hairlines, figures that draw themselves); the vocabulary does
not. There are no halls, volumes, entry numbers or invented section names, and no label
that repeats what it sits on.

Until version 2.0.0 (2026-12-02) this was three volumes behind a shell. Sections of this
file that described the old Cabinet dashboard (the affinity rose, the anchor, the
viewport-fit shell, the state dial) were removed with it; they are in git at `v1.2.0`.
That dashboard file and the clinical table remain in `public/` only as the seed's sources
and still follow the three tested rules in section 6.

The system rejects its anti-references: Notion / wiki blandness; the generic SaaS landing
formula; dark neon cyberpunk; cluttered stat-tile dashboards; and a front page that reads
as an index.

**Key Characteristics:**
- Drenched-dark, warm-tinted walls. The wall takes the colour of the system a receptor
  belongs to (`data-room` on `body`) and returns to neutral on the front page.
- Archival type trio: inscriptional display, grotesk body, mono for values and small labels.
- Engraving as signature: SVG figures that draw on with dashoffset.
- Colour is scarce. Vermilion marks the one thing that matters in a view.
- Drawn, not carded. A receptor is its figure; a medication is its plate.

## 2. Colors

A near-black warm-neutral field, one ceremonial accent, and a three-color diagnostic palette that doubles as the data-viz language. Every neutral is tinted toward the warm hue (75–85); nothing is pure black or white.

### Primary
- **Vermilion** (oklch(62% 0.19 35)): The single ceremonial accent. Selected specimen tick, key links, the live core of the brand mark, `::selection`. Used scarcely; its rarity is the signal.

### Secondary (the diagnostic / data-viz palette)
These three are functional, never decorative. They name receptor state and binding action. The published pages now carry action by the shape of a mark (see The Binding Mark), so these colours appear only on the unpublished source pages and in the Desk's status marks.
- **State Normal / Activates** (oklch(78% 0.085 158), green): normal physiological state; agonist action.
- **State Over / Inhibits** (oklch(66% 0.185 38), red-orange): overstimulated state; antagonist / blocker / inverse-agonist action.
- **State Under / Reuptake** (oklch(72% 0.10 245), blue): understimulated state; reuptake-transporter inhibition.

### Tertiary
- **Brass** (oklch(70% 0.055 80)): hairlines, rules, focus ring, partial-agonist / modulator action, and all metal. Lives mostly at low alpha (`brass-line` 0.28, `brass-faint` 0.14).

### Neutral
- **Wall Atrium** (oklch(17% 0.012 75)): the default page wall.
- **Wall Panel** (oklch(20% 0.013 75)): lifted surface, one shade up (plates, catalogue).
- **Wall Recess** (oklch(14% 0.011 75)): sunk wells, one shade down (inputs, controls, table head).
- **Wall Normal / Over / Under** (oklch(18% 0.030 158) / oklch(23% 0.060 28) / oklch(18% 0.045 255)): the exhibit wall repaints to these when a state is simulated.
- **Bone / Bone-dim / Bone-faint** (oklch(93% 0.012 85) / 72% / 63%): primary, secondary, and tertiary text.

### Named Rules
**The One Voice Rule.** Vermilion is ceremonial. It marks the one thing that matters in a view (the selected specimen, the live accent) and appears on a sliver of any screen. Spend it everywhere and it stops meaning anything.

**The Semantic-Color Rule.** The three state colors carry meaning, never decoration. Green/red/blue mean baseline/over/under in the Cabinet and activate/inhibit/reuptake in the Plate, and they mean the same thing in every component that shows them (matrix dots, rose petals, legends, tags). A color never switches jobs to encode identity or mood.

**The Tinted-Neutral Rule.** No `#000`, no `#fff`. Every neutral carries a trace of the warm hue (75–85, chroma 0.011–0.018). Pure gray reads as foreign here.

## 3. Typography

**Display Font:** Marcellus (Roman inscriptional capitals; museum-plaque lettering)
**Body Font:** Schibsted Grotesk (400 / 500 / 700)
**Label / Mono Font:** Fragment Mono (catalog numerals, metadata, all-caps labels)

**Character:** Inscriptional display over a quiet grotesk, with a monospace doing the card-catalog work. The pairing reads as a museum caption beside a laboratory ledger, authoritative without being stiff.

### Hierarchy
- **Display** (Marcellus 400, clamp(1.7rem, 3.6vw, 2.6rem), line-height 1.05, +0.04em, uppercase): plate titles and section heroes.
- **Title** (Marcellus 400, 1.125rem, +0.03em): specimen names, catalogue cell names, monitor status.
- **Body** (Schibsted Grotesk 400, 1rem, line-height 1.65): mechanism prose, presentation bullets, warnings. Cap measure at 65–75ch.
- **Label** (Fragment Mono 400, 0.6875rem, +0.14em, uppercase): section labels, kickers, counts, provenance, all controls.

**There is exactly one label step.** `--lbl` (0.6875rem / 11px) is the floor for any text a reader has to act on. A second token, `--lbl-sm`, once shipped at 0.6rem (9.6px) and carried real controls on four pages; it is retired to an alias of `--lbl` and must never be given a smaller value again. `test/design-conformance.test.js` enforces both the floor and the alias across every published page.

### Bench scale (medication bench prototype)
The bench is read at arm's length while a learner drags a dose, so it runs one step larger than the shelves. These steps live only in `docs/superpowers/mockups/medication-bench-v3.html` until the bench ships.
- `--fs-title` clamp(2.2rem, 3.6vw, 3rem), Marcellus: the medication name.
- `--fs-readout` 2.1rem, Marcellus: the dose and time readouts ("300", "2").
- `--fs-specimen` 1.5rem, Marcellus: symptoms the medication relieves, the specimens of the page.
- `--fs-body` 1.05rem, Schibsted Grotesk: side-effect items, controls, the detail line.
- `--fs-small` 0.9rem: region names, the legend, readout units.
- `--fs-meta` 0.8rem, Fragment Mono: rose and figure labels, time ticks. This step is the bench's floor; it must not drop below `--lbl`.

### Named Rules
**The Catalog-Hand Rule.** Index numerals, counts, drug names in the affinity chart, and every control label are set in Fragment Mono. The mono is the catalog hand; prose and titles never borrow it.

**The Inscription Rule.** Marcellus is always uppercase with open tracking when used large. Never set body copy in the display face; never set a label in it.

## 4. Elevation

The system is flat by default and conveys depth through tonal layering, not shadow. The three wall tones (recess < atrium < panel) do the work: controls and table heads sink to `wall-recess`, surfaces lift to `wall-panel`, and inset wells use `oklch(0% 0 0 / 0.12–0.18)` washes. Borders are brass hairlines, never drop shadows for separation.

### Shadow Vocabulary (state-only)
- **Masthead lift** (`box-shadow: 0 1px 0 var(--brass-faint), 0 8px 28px oklch(0% 0 0 / 0.35)`): appears only once the page is scrolled (`.is-scrolled`), signaling the bar has detached.
- **Dialog** (`box-shadow: 0 24px 60px oklch(0% 0 0 / 0.5)`): the one floating surface; depth justifies the lift.

### Named Rules
**The Flat-By-Default Rule.** Surfaces are flat at rest. A shadow is a response to state (scroll, modal), never ambient decoration. If a panel needs separating at rest, it gets a brass hairline or a tonal step, not a shadow.

**The No-Glass Rule.** Backdrop blur is not a default. Glassmorphism is reserved for the rare true overlay (the dialog veil) and never used to dress up a resting surface.

## 5. Components

### The binding mark (signature)

One vocabulary draws every binding on the site (`public/assets/site/figures.js`,
`binding()` and `form()`). A membrane is two brass hairlines; a mark is set in it.

- **Rises above the membrane:** the medication activates the target. A ceiling bar over it
  means it only partly activates; a small ring beside it means it boosts the natural signal.
- **Hangs below:** it blocks the target, or stops a transporter. A bar under it means it
  pushes the receptor below rest.
- **A thin thread through the membrane:** it binds, and this collection records no action.
- **Bare membrane:** tested, nothing bound. **No membrane:** never tested.
- **Length is affinity** (pKi), on one scale everywhere. Vermilion marks the tightest hold.

**Shape carries action; hue does not.** A reader never has to learn a colour code, and a
mark that says "we have not established this" is always the thread, never a short bar.
**Never tested must not read as nothing bound**: the membrane itself is missing there.

The mark appears at three sizes: the medication plate, the strip on a receptor's page, and
the drawn key. A key lists only the marks its plate uses, as drawings with two or three
words each ("The longer, the tighter", "Blocks"), never as sentences.

### The medication plate

`FIG.plate`: one membrane with the sixteen measured targets in fixed order, grouped by
family. It is the head of a medication's page and the centre of the front page. Each
target label opens that receptor's page. Two medications can share a plate: the second is
drawn dotted in brass beside the first, and identity rides the dotting, never a hue.

On the front page the plate is live: it redraws for whichever medication is pointed at in
the class row, highlighted in the search, or next in a short cycle of well-known ones.
The membrane is held at one height across redraws so only the marks move. The cycle stops
for good at the first sign of the visitor (typing, pointing at the plate or a name).

### The strip

`FIG.chandelier`, on a receptor's page: one mark per medication measured at that receptor,
grouped by action, ordered by affinity. Hovering a mark names the medication and its
value; clicking opens its page. It sits above the columns that list the same medications
by name, so the picture comes first and the lookup second.

### Engraving

The receptor figures: three archetypes (seven-helix receptor, ligand-gated channel,
transporter) in one line vocabulary of `stroke`, `stroke faint` and `stroke warm`, drawn on
via `pathLength` and dashoffset, staggered by `--draw-order`. One helix or subunit is warm
per receptor. On the front page each figure draws when it scrolls into view, and the
clicked figure flies to its place on the receptor's page. On a receptor's page the same
receptor is drawn three times over the clinical columns: blocked, at rest, activated.

### Front page

One screen: title, search, the row of twelve medication classes with the chosen class's
medications under it, and the live plate. **Any medication is reachable from this screen
in two moves**, a class then a name, or a few typed letters. Below the fold, the receptors
as figures grouped by system. Two earlier versions were rejected by the owner and should
not come back: two long lists side by side ("more like an index than an intro"), and
medications folded away below the receptors ("takes too long to find the medication").

### Lists and columns

- **Action columns** (receptor page): a Marcellus heading that is a plain verb phrase
  ("Activate it", "Block it"), a brass rule, then rows of name left and pKi right in mono.
- **One-line lists**: anything secondary to the columns (no action recorded, tested and
  nothing bound) is one sentence of linked names in `bone-dim`, not another column.
- **Clinical columns**: "In deficit", "At baseline", "In excess", in that order, low
  activity to high, matching the three figures above them.
- **Facts box** (class, ligand, signal; and a medication's class and source): the one
  bordered box on a page, brass hairline, mono labels.

### Layout

- A receptor's page and a medication's page each use one two-column split for their head
  and the rows below it, so text starts on the same vertical line down the page
  (`--split`, `--gutter` and `--col-gap` in `medication.css`; `.entry-grid` in
  `receptor-function.html`). Change the token, not an individual grid.
- Spacing is a fixed rhythm, not a share of the window's height.
- Desktop first: the pages are checked at 1280, 1440 and 1920 wide. Below 900px grids
  fall to one column.
- Phones: below 640px a separate block of rules takes over (in `receptor-function.html`
  and `medication.css`), checked at 360, 390 and 430 wide. Figures laid out in pixels
  (the live plate, the affinity strip, a medication's plate) sit in a `.swipe` wrapper
  and are drawn wider than the screen, scrolling sideways with a fade at the right edge.
  The wrapper has no style above 640px, so phone rules never reach the desktop.

### Inputs and links

- **Search field:** no box, a brass-line underline that brightens to brass on focus.
  Results drop directly under it; the highlighted one is vermilion.
- **Links:** text in `bone-read` or `bone-dim` that turns vermilion on hover. A link that
  needs to look like one at rest gets a brass-line underline.
- **Focus:** the global `:focus-visible` outline, 1px brass at 3px offset.

### The Conservator's Desk (the working surface)

The site is read; the Desk is worked. It uses the same materials, at a tool's density rather than an exhibit's pacing: no scroll choreography, no reveal-on-enter, nothing that costs a curator a beat.

**Vermilion means unsourced here.** The One Voice Rule says the accent marks the one thing that matters in a view, and in the Desk that is a claim with no paper behind it. Nothing else on that surface may take the accent, including anything that wears it on the public pages.

**The ledger is the spine.** The database keys a source to a receptor or to a single binding, never to a field, so the receptor's ledger heads an evidence rail beside the content it backs, with the review checks under it, and each binding carries its own citation on its own row. The layout states the real relationship rather than implying a per-field model that does not exist. The content column and the rail scroll independently, so checking a field against its papers is a glance across, never a scroll away: the ledger's first placement, stacked above the content in one shared scroll, said the same true thing about the schema but made every verification a vertical round trip. Below the split the rail has no column to dock in, and the pane returns to one page scroll in reading order: name, papers, checks, content.

**A check states its own workload.** Review checkboxes report what is still outstanding ("4 of 5 not verified yet") rather than being a box you can tick having done nothing. A checklist that cannot see the work is an audit trail, not a guide.

**Density has a floor.** Where one specimen carries 55 bindings, they are one scannable line each with the controls one click in. Fifty-five expanded cards is the banned card grid, and it answers none of the questions the list exists for.

**Optimistic, but reversible.** Edits apply immediately and save on a debounce, and anything the atlas cannot regenerate rolls back if its save fails. Review state is the only data in the project that exists nowhere else.

## 6. Do's and Don'ts

### Do:
- **Do** keep vermilion ceremonial, one accented thing per view (The One Voice Rule).
- **Do** let shape, not hue, say what a medication does at a target, and keep green/red/blue strictly semantic wherever they still appear (The Semantic-Color Rule).
- **Do** let fill, not hue, separate a claim from the absence of one. Brass filled is the
  positive-modulator action; brass hollow is affinity known with no curated action. Any
  mark that says "we have not established this" is drawn unfilled, in every surface that
  draws it (The Hollow-Means-Uncurated Rule).
- **Do** tint every neutral toward hue 75–85; convey depth with the three wall tones, not shadows.
- **Do** present each receptor as its engraving and each medication as its plate, and let them draw on as the signature motion.
- **Do** set values and small labels in Fragment Mono; titles in Marcellus; prose in Schibsted Grotesk at 65–75ch.
- **Do** use plain names: receptor, medication, the verb for what a drug does.
- **Do** ease with `cubic-bezier(0.16, 1, 0.3, 1)` (expo-out); animate transform/opacity/clip, not layout.
- **Do** honor `prefers-reduced-motion` with instant final states.

### Don't:
- **Don't** drift into Notion / wiki blandness: white pages, emoji icons, gray sidebars.
- **Don't** build the SaaS landing formula (gradient-blob hero, three feature cards) or a cluttered stat-tile dashboard.
- **Don't** go dark-neon cyberpunk; this is tungsten-on-charcoal, not neon-on-black.
- **Don't** use `#000` or `#fff`, or any untinted gray.
- **Don't** use gradient text (`background-clip: text`), side-stripe accent borders (>1px colored `border-left/right`), the big-number hero-metric template, or identical icon-heading-text card grids.
- **Don't** use backdrop blur on resting surfaces; reserve it for the true overlay only.
- **Don't** repurpose a state color to encode identity or mood, and don't reach for a second accent beside vermilion.
- **Don't** nest cards/plates, wrap everything in a container, or use em dashes in copy.
- **Don't** put a small uppercase label over a heading, number things that need no number, or write a caption or instruction that repeats what the page already shows. If the purpose is obvious, the label goes.
- **Don't** bring back museum vocabulary (halls, volumes, specimens, accession numbers) on the public pages.
- **Don't** add a magnifier or other instrument to a figure that has nothing further to show.
- **Don't** right-align a stack of rows against each other. Rows of different widths
  sharing a right edge have a ragged left one, and the block reads as a centred stack the
  moment it wraps. Keys and metadata blocks get one left edge, wherever the block itself
  sits.
- **Don't** let a figure set the height of the block it sits beside. A square sized off its
  own column is as tall as that column is wide, which is routinely more than the prose next
  to it needs; the surplus then shows up as a hole in the reading column and as scroll
  under the section. The figure takes its height from the row and derives its size from
  what is left, with a floor so it can never become a thumbnail.
- **Don't** put a final resting state behind `requestAnimationFrame`. A tab that is not
  painting never runs the callback, and the element is stranded in its entry state. Commit
  the entry state with a forced reflow and ask for the resting one in the same task.
