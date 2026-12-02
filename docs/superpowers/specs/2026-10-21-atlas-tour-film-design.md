# The Atlas tour film

A three-to-five-minute video of the Receptor Atlas for a reviewing attending, made from
real footage of the live site with animated cards between. No voice in this first cut;
captions carry the story. Owner's direction, 2026-10-21.

## What it is for

The same job as the tour page (`docs/atlas-tour/`): show the idea and the workflow of an
unfinished site so the attending can react to the direction, with the Cabinet's
Catalogue as the centrepiece and a standing statement that every sentence, number and
citation on the site is placeholder pending review.

## Form

1920 × 1080, 30 fps, H.264 MP4, about 4 minutes 15 seconds, silent. Written to
`docs/atlas-tour/film/atlas-tour.mp4`.

The footage is the live site (`https://fresco-esio.github.io/receptor-atlas/`) driven
and recorded in headless Chrome at 1920 × 1080, with a drawn pointer so clicks and
hovers are visible. The bench clip is the local mockup. Footage sits in a plate near
the top of the frame with one caption line beneath it in the Atlas's own register;
cards (title, thesis, chapter breaks, notice, questions, end) are animated HTML in the
same register. Everything is composed in one HTML film page and recorded end to end.

## Shot list

| Start | Scene | Kind |
|---|---|---|
| 0:00 | Title: The Receptor Atlas, and the standing notice | card |
| 0:12 | Thesis: teaching starts from the disorder; the Atlas starts from the target; three questions, three volumes | card |
| 0:30 | Rotunda: scroll through the three volumes | footage, 18 s |
| 0:48 | Chapter I card; Archive: hall, the 5-HT2A plate drawing itself, the index | card + footage, 24 s |
| 1:15 | Chapter II card; Cabinet: D2, antagonism, agonism, tone, the binding list | card + footage, 30 s |
| 1:50 | Catalogue: rose follows the pointer down the SSRIs; pin risperidone; compare quetiapine and clozapine; anchor D2; a tooltip | footage, 80 s |
| 3:10 | Chapter III card; Ledger: filter dopamine, open D2, the NMS card | card + footage, 22 s |
| 3:35 | The bench mockup: dose and time dragged, labelled mockup | footage, 20 s |
| 3:55 | The notice; four questions for her; the URL | cards |

## Files

- `docs/atlas-tour/film/record.mjs`: drives the site and records each clip (CDP screencast → ffmpeg → `clips/*.webm`).
- `docs/atlas-tour/film/film.html`: the composed film, driven by a timeline; plays the clips.
- `docs/atlas-tour/film/render.mjs`: records the film page and writes the MP4.

## Not in scope

No voice track in this cut. No change to the site. The tour page stays as the written leave-behind.
