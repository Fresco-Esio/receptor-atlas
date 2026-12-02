# Merged site: implementation plan

Spec: `docs/superpowers/specs/2026-12-02-merged-site-design.md`. Executed inline in the
session that wrote it, one commit per task.

**Goal:** one site of two page kinds (receptor, medication) behind one front page.

**Architecture:** `public/receptor-function.html` becomes the site. Its home view is the
front page; its entry view is the receptor page. It loads `assets/cabinet/data.js` and
`figures.js` for the roster and the action forms, overlays `/api/atlas/cabinet/binding`,
and reads `/api/atlas/ledger/clinical` for baseline, excess and deficit.
`cabinet-medication.html` stays and links back into it.

Key maps (already in the code): Archive entry number → canon key (`NUM2CANON`), canon →
Cabinet target id (`CABINET_TARGET`, moved from the retired shell), Ledger row `no` →
canon (`NO2CANON`, from the clinical table page).

## Task 1: receptor page
- `receptor-function.html` `entryMarkup`: keep title, figure, abstract, Class / Ligand /
  Signal. Remove entry number, loupe markup + `attachLoupe`, figcaption, body, tags,
  Presentation / Status / See also, the Esc hint, the facet rail.
- Add `bindingSection(entry)`: medications grouped by action form (`FIG.form`), sorted by
  pKi, each linking to `cabinet-medication.html?m=<slug>`. Empty string when the entry has
  no Cabinet target.
- Add `clinicalSection(entry)`: Baseline, Excess, Deficit from the clinical payload. Empty
  string when there is no row.
- Verify: entries 7 (both sections), 4 (neither), 14 (clinical only), 8 (binding only).

## Task 2: front page
- Replace hero, manifesto, halls, catalogue and colophon in `#viewHome` with: title,
  search input, receptors by system, medications by class.
- Search filters both lists as you type; Enter opens the first match; `/` focuses it.
- Remove the wayfinder, the rail and the Atlas button, with the setup code that needs them.
- Verify: every entry and every medication is listed and reachable; no console errors.

## Task 3: medication page and retirements
- `cabinet.js`: `U.hall`/`U.row` → front page; `U.t` → receptor page or null; drop the rail,
  the Atlas tab; Index lists receptor pages.
- Delete `cabinet.html`, `cabinet-target.html`, `home.js`, `target.js`,
  `the-receptor-atlas.html`. `scripts/publish.js`: the front page is `index.html`; the
  old dashboard and clinical table leave the build unless a seed script reads them from
  `public/`, in which case they stay in the repo unlinked.

## Task 4: label pass
- Medication page: entry numbers, roman hall numerals, "No. 0xx" in the walk.
- Receptor page: anything left that names halls, plates, volumes or the Archive.

## Task 5: Desk
- `desk/desk.template.html`, `desk-core.mjs`: plain names for Cabinet / Ledger / Volume
  III; mark body, presentation, tags and figure caption "not shown on the site". Rebuild
  with `npm run desk:build`.

## Task 6: tests and docs
- Update `test/publish.test.js`, `test/design-conformance.test.js`,
  `test/cabinet-pages.test.js` to the new page set. `npm test` (back up and restore
  `db/curator-state.json`).
- CHANGELOG, PRODUCT.md, DESIGN.md.
- Sweep every receptor and medication page at 1280 / 1440 / 1920 for errors and overflow;
  check no link leads to a removed page. Refresh the trial site.
