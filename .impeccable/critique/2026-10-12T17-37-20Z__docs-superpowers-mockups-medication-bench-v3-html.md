---
target: medication bench v3 prototype
total_score: 21
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
target_identity: "file:O:\\Receptor Museum\\atlas-app\\docs\\superpowers\\mockups\\medication-bench-v3.html"
target_fingerprint: "sha256:16c0d41a25065a1604b1fd1f2c05577cfee677b6d21944dba5c4e815117a6f65"
target_path: "O:\\Receptor Museum\\atlas-app\\docs\\superpowers\\mockups\\medication-bench-v3.html"
timestamp: 2026-10-12T17-37-20Z
slug: docs-superpowers-mockups-medication-bench-v3-html
---
Method: dual-agent (A: design review · B: detector + browser evidence). Browser overlay unavailable: new tabs could not open the file:// target; A inspected the already-open tab instead.

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 3 | Readouts and filling marks are clear; nothing shows where "now" sits against each onset window |
| 2 | Match System / Real World | 2 | Rose rings 6–9 have no unit; "acting on" covers both relief and harm |
| 3 | User Control and Freedom | 2 | Drag-only sliders, no reset or dose presets; hover focus can stick |
| 4 | Consistency and Standards | 3 | One token system; time tick labels sit on a linear spread over a log axis |
| 5 | Error Prevention | 3 | Bounded inputs, nothing destructive |
| 6 | Recognition Rather Than Recall | 1 | Comparing 50 vs 400 mg means remembering one state while reading the other |
| 7 | Flexibility and Efficiency | 2 | No keyboard path to petals or symptoms; no compare mode |
| 8 | Aesthetic and Minimalist Design | 2 | Five instruments compete at once; no single object lit first |
| 9 | Error Recovery | 2 | Symptoms leave silently; motion is the only signal |
| 10 | Help and Documentation | 1 | One legend; rose, petal length and sparkline unexplained on the page |
| **Total** | | **21/40** | **Acceptable** |

## Design Specificity Verdict

LLM: authored for this product. The Cabinet rose, engraved brain, brass hairlines, three-face type and the log time track belong to the Atlas. The failure is composition: rose, brain, key, dose rail and time rail all ask to be read first, which reads as an instrument panel rather than one object lit deliberately.

Deterministic scan: 13 advisory findings, exit 0. 12 design-system-font-size (off-ramp sizes at lines 20, 25, 32, 64, 76, 77, 78, 83, 96, 103, 113, 115), 1 design-system-radius (line 87, 1px on the diamond legend glyph). The radius finding is a false positive (keeps the diamond sharp). The font sizes are deliberate: the owner asked for larger type than DESIGN.md's ramp; the right fix is to add these steps to the ramp, not shrink them. Browser overlay injection did not run.

## Priority Issues

1. [P1] No focal object. Fix: give the brain-and-key pair primacy, demote the rose to a supporting plate, hide via-receptor tags until hover. Command: /impeccable layout, /impeccable distill.
2. [P1] The 50 vs 400 mg question has no answer surface. Fix: pin a comparison dose shown as ghost petals and ghost marks. Command: /impeccable shape.
3. [P1] Keyboard and assistive tech. Petals and symptoms not focusable; reduced motion leaves the arrival running; sliders announce raw values (time 0–1000); aria-live caption chatters during drags. Command: /impeccable harden.
4. [P2] Default caption is narration and blurs relief with harm. Fix: no default sentence; hover caption states "relieves" or "can cause". Command: /impeccable distill.
5. [P2] Time tick labels off the log scale; faint secondary text near 3:1. Command: /impeccable polish, /impeccable typeset.

Considered and set aside: restoring a stub for screened-but-inert rose slots (owner removed outlines deliberately).

## Persona Red Flags

Jordan (medical student): unlabelled rings 6–9; "pKi" never explained; legend far from the marks; vermilion spent on the provisional flag.
Sam (keyboard/screen reader): no focusable petals or symptoms; arrival runs under reduced motion; raw slider values; antagonist red vs partial brass close for protanopes.
Priya (PGY-1, 50 vs 400 mg): single-dose view; 300→600 mg changes only petal length so the drag looks broken; curated thresholds read as measured occupancy; on mobile the key sits ~1,000px below the rose.

## Minor Observations

Pending marks keep action colour, against "colour means it is happening". Body view: figure outweighs its key. Leaders cross the brain outline. Hover focus can persist after the pointer leaves. Brain role="img" hides circuits from assistive tech.

## Questions to Consider

If the learner's real question is a comparison, why is the page built around one dose? Should a symptom mark carry receptor colour at all? Would a labelled floor ring be more honest than an unlabelled ramp that looks like occupancy?
