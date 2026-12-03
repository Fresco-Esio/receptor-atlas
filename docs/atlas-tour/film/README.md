# The tour film

> This tour and film show the three-volume Atlas as it was before 2.0.0 (2026-12-02). The
> site is now one front page, receptor pages and medication pages. The film is kept as a
> record; it would need re-shooting to show the current site.

`atlas-tour.mp4` is a 1920 × 1080, 30 fps, silent H.264 film of the Receptor Atlas for a
reviewing attending: real footage of the live site with animated cards between, captions
instead of a voice, about 4 minutes 55 seconds. Design note:
`docs/superpowers/specs/2026-10-21-atlas-tour-film-design.md`.

## How it is made

Everything runs in headless Chrome over the DevTools protocol (`cdp.mjs`); no playwright.
Needs Node 22+ and ffmpeg on PATH, and the repository served on port 4192:

```
node docs/superpowers/mockups/bench-v4/final-v5/serve.mjs 4192
```

1. `node record.mjs` drives the live site (and the bench mockup from 4192) and records one
   clip per stop into `clips/*.mp4`, with a drawn pointer so clicks and hovers show.
   Pass clip names to redo only some: `node record.mjs catalogue bench`.
2. `film.html` is the composed film: the cards, the plate the clips play in, and the
   captions, all on a timeline in its `plan` array. Open
   `http://localhost:4192/docs/atlas-tour/film/film.html#play` to watch it in a browser.
3. `node render.mjs` records `film.html` end to end and writes `atlas-tour.mp4`.

Captions are timed against the clips by hand (seconds from the start of each clip). If a
clip is re-recorded, check its contact sheet before trusting the old times:

```
ffmpeg -i clips/catalogue.mp4 -vf "fps=1/5,scale=480:-1,tile=4x5" -frames:v 1 sheet.png
```

## Adding a voice later

The film is silent by design in this cut. A narration track can be muxed in without
re-rendering: `ffmpeg -i atlas-tour.mp4 -i voice.m4a -c:v copy -c:a aac -shortest out.mp4`.
