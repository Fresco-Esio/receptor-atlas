---
target: medication bench v3 prototype (after six passes)
total_score: 23
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:O:\\Receptor Museum\\atlas-app\\docs\\superpowers\\mockups\\medication-bench-v3.html"
target_fingerprint: "sha256:742b0e50ae053e0741c47f09a41ccdaab25bc849d695e12c5d7a1f258a3cf399"
target_path: "O:\\Receptor Museum\\atlas-app\\docs\\superpowers\\mockups\\medication-bench-v3.html"
timestamp: 2026-10-12T17-59-33Z
slug: docs-superpowers-mockups-medication-bench-v3-html
---
Method: dual-agent (A: design review · B: detector + browser evidence). Browser overlay unavailable: detect.js injection blocked (net::ERR_BLOCKED_BY_CLIENT from the data: snapshot).

## Design Health Score
| # | Heuristic | Score | Key Issue |
|---|---|---|---|
| 1 | Visibility of System Status | 3 | Readouts live; arriving vs present shown only by fill level |
| 2 | Match System / Real World | 3 | Clinical copy strong; receptor codes assume prior knowledge |
| 3 | User Control and Freedom | 2 | Pin can only be cleared and re-set; Escape just blurs |
| 4 | Consistency and Standards | 2 | Symptom rows have pointer cursor + tabindex but no activation |
| 5 | Error Prevention | 3 | Bounded, stepped inputs |
| 6 | Recognition Rather Than Recall | 1 | Mechanism (via) only on hover/focus; no tap path |
| 7 | Flexibility and Efficiency | 2 | Compare exists but only dose vs dose, not time vs time |
| 8 | Aesthetic and Minimalist Design | 3 | Clear focal pair now; 300 mg still dense |
| 9 | Error Recovery | 2 | Provisional flag is one small line |
| 10 | Help and Documentation | 1 | Rose has no on-page encoding legend |
| **Total** | | **23/40** | **Acceptable** |

## Design Specificity Verdict
LLM: authored for this product (Cabinet rose geometry, log PK track with real markers, circuit-grouped specimen key). Deterministic: 1 advisory (design-system-font-size, line 67, 12px brain source label), down from 13; bench scale now in DESIGN.md.

## Priority Issues
1. [P1] Mechanism unreachable on touch: via tags hover/focus only. Fix: click/Enter on a row (or label) pins the trace.
2. [P1] Rows and rose labels look like controls but do nothing on activation. Fix: same pinned trace; aria-describedby over aria-label on li.
3. [P2] Compare copy never states the time point; ghost petals hide under live petals. Fix: name the time in the compare line; draw ghosts above fills.
4. [P2] Rose encoding has no legend. Fix: one line + four swatches under the rose.
5. [P2] Brain source labels render ~9px. Fix: raise to --fs-meta at render scale.

## Persona Red Flags
Student: rose encoding and log axis unexplained. Keyboard/SR: ~23 tab stops with no activation; 1px focus ring. PGY-1: compare reads as steady state; engagement may read as efficacy.

## Minor Observations
B's low-contrast items (opacity .15) are the deliberate dimming during a trace, not resting state. A's 375px overflow concern did not reproduce in the parent test (375 wide, no overflow).

## Questions to Consider
Should rows carry evidence grade? Compare two times instead of two doses? Does the rose belong in the first view?
