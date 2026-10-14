# Symptom-target research (2026-10-12)

This is the output of the `symptom-target-mapping` workflow. It ran 20 agents and has four stages:

1. One researcher per receptor cluster maps each receptor action to specific, sourced symptoms (rating-scale items, never disorder names), using PubMed.
2. A skeptic per cluster tries to refute each mapping.
3. A synthesis stage builds one symptom vocabulary.
4. A completeness critic checks the result against the 13 pilot drugs.

Until 2026-10-13 it lived only in a temporary scratch folder. It is copied here so it is not lost. It has **not** been merged into `../data/`. The bench still runs on the hand-written quetiapine data from v3.

## Files

- `symptom-target-mapping.json`: the corrected run (`research2.json` in the original scratch folder).
  - `stats`: 80 mappings kept, 98 revised, 61 dropped, 1 unverified.
  - `synthesis.vocabulary`: 56 symptoms, each with an id, label, kind, domain, region and definition.
  - `synthesis.regions`: 18 regions.
  - `synthesis.mappings`: 129 target-action-to-symptom rows, with direction, strength, sources and onset.
  - `synthesis.quetiapine`: PK values (half-life 5 h, Tmax 1.2 h, PMID 18294091) and symptom onsets. It has no dose bands.
  - `synthesis.open_questions`: 10 open questions.
  - `critique.gaps`: 24 gaps.
  - `cleaned`: 46 target-action entries (cluster, target, action, notes, effects), as they stood after the skeptics' verdicts.
- `symptom-target-mapping.workflow.js`: the script that produced it, kept for reruns.

## Read before using it

The critique is blunt, and these points stand:

- **Sourcing is mostly unverified.** Only 8 PMIDs were retrieved through PubMed in that session: 23809226, 20931407, 32726002, 24830305, 20614105, 18312041, 18294091 and 15228157. Every other citation was carried over from the cluster stage. The Atlas rule ("a claim the evidence cannot support does not ship") means each row needs its source checked before it is used.
- **Quetiapine has no sourced dose bands.** The `from`/`full` doses in `../data/quetiapine.js` remain the v3 values, which have no sources.
- **Quetiapine's symptoms** are attributed to the parent drug as a whole, not to receptor actions. That breaks the attribution rule.
- **Coverage gaps:**
  - bupropion has no mappings;
  - mania items (pressured speech, decreased need for sleep, grandiosity) are missing from the vocabulary. On 2026-10-14 three YMRS items (elevated mood, irritability, pressured speech) were added for quetiapine with PubMed sources, in `../data/quetiapine-treats.js` (loaded by final-v5 only); decreased need for sleep and grandiosity are still missing;
  - tardive dyskinesia, seizures and other decisive side effects have no entries;
  - SSRI and SNRI rows are class-level only.
- **Some rows** are cluster-level or total-score-level, not item-level. Some sit on the wrong region, for example dizziness on the locus coeruleus.
