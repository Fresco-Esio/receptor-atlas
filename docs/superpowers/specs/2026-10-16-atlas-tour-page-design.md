# The Atlas tour page

A guided tour of the Receptor Atlas for a reviewer who has never seen it, written so the
owner can present it live and then send it as a link. Approved 2026-10-16.

## Purpose

The owner is presenting the Atlas to an attending while the site is unfinished. The
attending should come away understanding the idea and the workflow, able to give
feedback on the direction, and clear that every sentence, number and citation on the
site is placeholder pending review. The Cabinet's Catalogue (the Binding Affinity
Plate) is the part most likely to interest her, so it gets the longest chapter.

## Form

One standalone HTML page, `docs/atlas-tour/index.html`, with its screenshots in
`docs/atlas-tour/shots/`. No build step, no server. It is also published as a private
Claude artifact so it can be sent as a link.

It is written in the Atlas's own register (near-black walls, Marcellus display,
Schibsted Grotesk body, Fragment Mono for small labels, brass hairlines) so it reads as
part of the work, but it is a manual: plain sentences, generous captions, no eyebrow
labels over every section. Desktop first (1280 wide and up); it must still read on a
narrow window but is not designed for phones.

## The standing notice

A fixed band at the top of the page, repeated in the footer, and a small tag on every
screenshot: the site is a prototype; every sentence, number and citation is placeholder
pending review; the feedback wanted is on the structure and the workflow, not the
content.

## Reading order

1. **The idea in one paragraph.** Learn a medication by its targets rather than by
   disorder. One receptor, three questions: what it does (Archive), what binds it
   (Cabinet), how it presents (Ledger). The "follow this receptor" thread that carries
   one entry across the three volumes.
2. **How each stop reads.** Every stop has the same four parts: what you will see (a
   screenshot), what to click (the live script), what the design is trying to do, and
   one feedback question.
3. **Stop I, the Archive.** Short. A hall, a specimen plate with its index number and
   engraved figure, the follow link.
4. **Stop II, the Cabinet.** The longest chapter, about 40% of the page, in three parts:
   - the Cabinet view of one receptor: physiologic tone, agonism, antagonism, and the
     ranked "binding at this target" list with measurement counts;
   - the Catalogue, the Binding Affinity Plate: 92 agents against 16 targets, the
     affinity rose, hover to trace, click to pin and compare two drugs, anchor a column,
     filter by name; the legend explained (dot size is pKi, colour is action, ring is
     screened with no binding, blank is never screened);
   - where the numbers come from: one source (NIMH PDSP Ki database), human receptors,
     median in log space, shown as pKi; direction from IUPHAR/BPS; spread and count
     behind every cell. Framed as "this is the rule; the values still need review".
5. **Stop III, the Ledger.** Short. A row from baseline into excess and deficit, opening a
   row for mechanism and references.
6. **Where it is going.** One screenshot of the medication bench mockup
   (`docs/superpowers/mockups/bench-v4/final-v5/`), labelled as a mockup: pick a drug,
   set dose and time, see targets, symptoms and regions. The drug-first direction the
   owner restated on 2026-10-12.
7. **Feedback sheet.** Eight direct questions grouped under direction, the catalogue,
   what to cut, what is missing. Reads on its own and prints.
8. **The live script.** A compact click-by-click order with URLs for presenting on a
   laptop in about ten minutes.

## Screenshots

Taken from the live site (`https://fresco-esio.github.io/receptor-atlas/`) at 1440 x 900,
and from the bench mockup served locally. Each is captioned and carries the placeholder
tag. They are stills; the page says that the motion is part of the design and is best
seen live.

## Not in scope

No change to the live site or the app. No new atlas content. The older simulated
walkthrough at `public/receptor-atlas-demo.html` is left as it is.

## Done when

The page renders with every screenshot present, the notice is visible at the top, in the
footer and on each shot, the Cabinet chapter is the longest, and the artifact link opens
the same page.
