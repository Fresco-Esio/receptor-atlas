# Earlier bench studies (archived 2026-10-14)

The pages that came before the current bench (`../final-v5/`). They are kept so they can still be opened side by side with it; none is being developed. Each opens straight from disk and reads the shared files one folder up (`../../data/`, `../../model.js`, `../../figures/`, and for `final/` also `../../bench-meta.js`).

- `final/`: the v4 Plate, the bench before v5. Its account of decisions is in `../brief/feature-spec.md`.
- `plate/`, `instrument/`, `atlas/`: the three design directions judged in rounds 1 to 3 (`../brief/synthesis-round1.md`, `../brief/judges-round3.md`). `atlas/` is the "Atlas Folio" direction of the bench, not the Receptor Atlas app, which lives at the repository root.
- `diagnosis-v3/`: shoot.mjs steps used to diagnose the v3 bench (`../../medication-bench-v3.html`).

Not archived, because they are still used:

- `../../medication-bench-v3.html`: the source of truth for behaviour; `../model.test.mjs` checks the model against values captured from it (`../parity/`), and DESIGN.md cites it.
- `../parity/`: the captured v3 values the model test reads.

Screenshots, audit dumps and logs from these pages' check and judge runs were not tracked and were deleted on 2026-10-14; re-run a page's steps files through `../../tools/shoot.mjs` to regenerate them. Paths inside the steps files and briefs are as they were when written.
