# One site: receptors and medications

Date: 2026-12-02. Status: built and released the same day as 2.0.0.

**What changed during the build**, after the owner saw it running:

- The front page is not "two lists side by side". The owner found that cluttered, "more
  like an index than an intro". It opens on a search, a row of the twelve medication
  classes and one live plate that draws the chosen medication's binding. Receptors follow
  below as drawn figures. A version with medications folded at the bottom was also
  rejected because finding a medication took too long.
- A receptor's page gained the affinity strip and the three state drawings from the
  Cabinet's target pages, at the owner's request.
- "Effect unrecorded" is one line under the binding columns, not a column, because it
  means "not recorded here", not "no known effect".
- The list of actions beside a medication's name was removed as a repeat of its plate.

The sections below are the note as first agreed.

## Why

The Atlas has three volumes (Archive, Cabinet, Ledger), each with its own landing page,
and a receptor's information is split across three places. The owner finds this
repetitive: the same receptor has an Archive entry, a Cabinet target page and a Ledger
row. The landings are redundant, and decorative labels repeat what the page already
shows. The goal is a clean, direct presentation of receptors, medications and binding,
in the visual style of the Archive and the new Cabinet, with no invented section names.

## The three kinds of page

### Front page

- A search box at the top that finds medications and receptors.
- Two lists side by side: receptors grouped by system, medications grouped by class.
  Group names are plain headings. Each item is one click from its page.
- No intro screen, no volumes, no halls.

### Receptor page

Built by extending the Archive's entry view in `public/receptor-function.html`, so the
opening, figure and transitions stay as they are.

1. Name, figure, and the short summary (`abstract`).
2. What binds it: medications grouped by action (activate, partly activate, block,
   effect unrecorded) with pKi, as on `cabinet-target.html` today. Omitted when the
   receptor has no binding data (the Archive has 24 receptors; binding covers 16 targets).
3. Clinical picture: baseline, excess and deficit, from the Ledger's data. Omitted when
   the Ledger has no row for the receptor.
4. Previous and next receptor.

Medication names link to medication pages.

### Medication page

`public/cabinet-medication.html` as it is now (plate, key, summary by action, targets,
side-by-side view). Each target's name opens the merged receptor page.

## Removed

- The three-volume shell (`the-receptor-atlas.html` as a hub), the Archive landing, the
  Cabinet landing (`cabinet.html`) and the Cabinet target pages. **No redirects**: the
  owner confirmed nobody uses the old addresses.
- The Ledger as a separate table page.
- The magnifier (loupe) on receptor figures.
- From each entry as displayed: the long paragraph (`body`), the presentation line and
  the tags. They stay in the database.
- Labels that repeat what they label: hall numbers and receptor counts above system
  names, small text under entries, "one receptor, three volumes" and its variants,
  figure captions, entry numbers, volume names. The site keeps one plain title.

## Unchanged

- Type, colour, drawn figures and motion of the Archive and the new Cabinet.
- All data and displayed values; only their location changes.
- The Curator Desk, the API, the database, the seed sources. Files the seed and
  `cabinet-data.mjs` read from (the old dashboard, the clinical table) stay in the repo
  as data sources even if nothing links to them.

## Build order

1. Receptor page: strip the entry to the short summary, remove the loupe, add the
   binding and clinical sections.
2. Front page: search, receptors by system, medications by class. It becomes the
   site's index.
3. Rewire links: medication pages point at receptor pages; remove the hub, landings and
   target pages from navigation and from the publish build.
4. Label pass across all remaining pages.
5. Tests and docs: update publish, design-conformance and cabinet-pages tests; CHANGELOG,
   PRODUCT.md and DESIGN.md.

Work is shown locally, then on the trial site. The live site is pushed only when the
owner says so.

## Checks

- Every receptor page opens with no script errors at 1280, 1440 and 1920, with and
  without binding data and Ledger data.
- Binding values on a receptor page equal those on the medication pages.
- Search reaches every medication and every receptor.
- No link on the site leads to a removed page.
- `npm test` passes (back up and restore `db/curator-state.json` around it).
