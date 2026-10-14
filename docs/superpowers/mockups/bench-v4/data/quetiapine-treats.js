/* bench-v4 data: sourced additions to quetiapine's symptoms (2026-10-14), loaded after quetiapine.js by final-v5 only.
 *
 * The v3 symptom list leaned to what quetiapine can cause: 7 relieved, 8 caused, and none of its mania items, though acute
 * mania is one of its main uses. These rows add what the evidence supports at the level of a rating-scale item. They are
 * kept apart from quetiapine.js so the earlier mockups (archive/: atlas, plate, instrument, final) and model.test.mjs stay as they
 * were; merge them into quetiapine.js when those are retired.
 *
 * Each row carries its sources (src) and a note on what they show:
 *   - the item: McIntyre 2007, PMID 17391773 (doi 10.1016/j.jad.2007.02.007). Four pooled placebo-controlled trials in acute
 *     mania; quetiapine monotherapy beat placebo on each of the 11 YMRS items (p<0.05), from day 4 on the total score, and
 *     the gap kept growing to day 84 (-19.0 v -9.6). on: [96, 2016] (day 4 to week 12).
 *   - the dose: Ketter 2007, PMID 17383011 (doi 10.1016/j.jad.2007.02.006). Responders took 575 to 598 mg a day on average;
 *     the rows need D2, which the v3 dose bands (unsourced) engage from 300 mg.
 *   - the target: the antimanic effect is attributed to D2 blockade as a class inference: every antipsychotic shown to treat
 *     mania blocks D2 (Yildiz 2011 meta-analysis, PMID 20980991, doi 10.1038/npp.2010.192). No quetiapine study isolates it.
 *   - the region: the bench's placement, not a sourced claim (as for the v3 rows): elevated mood with reward (accumbens),
 *     irritability with threat (amygdala, as the research vocabulary places it), speech with the prefrontal cortex.
 *
 * Considered and not added (no item-level source found this session): anhedonia (BOLDER I improved 9 of 10 MADRS items at
 * 600 mg, PMID 15994719, but the abstract does not name them), negative symptoms (blunted affect, emotional withdrawal),
 * decreased need for sleep (a YMRS item, but its receptor cannot be told apart from H1's sleep effect).
 */
(function (G) {
  var q = G.BENCH && G.BENCH.drugs && G.BENCH.drugs.quetiapine;
  if (!q) return;
  var MANIA = { src: ['PMID 17391773', 'PMID 17383011', 'PMID 20980991'], note: 'YMRS item; D2 attribution is a class inference' };
  [
    { id: 'elev', label: 'Elevated mood', region: 'nac', via: ['d2'], on: [96, 2016], scale: 'YMRS 1' },
    { id: 'irrit', label: 'Irritability', region: 'amy', via: ['d2'], on: [96, 2016], scale: 'YMRS 5' },
    { id: 'speech', label: 'Pressured speech', region: 'pfc', via: ['d2'], on: [96, 2016], scale: 'YMRS 6' }
  ].forEach(function (s) {
    if (q.mind.some(function (x) { return x.id === s.id; })) return;
    s.src = MANIA.src; s.note = MANIA.note;
    q.mind.push(s);
  });
  /* sources found for v3 rows (their values are unchanged) */
  var add = {
    worry: ['PMID 16649820'],            /* Hirschfeld 2006: HAM-D psychic anxiety item improved in bipolar I and II depression */
    dmood: ['PMID 15994719', 'PMID 17110817', 'PMID 18059438']  /* BOLDER I and II (MADRS from week 1); Jensen 2008: norquetiapine NET and 5-HT1A */
  };
  q.mind.forEach(function (s) { if (add[s.id]) s.src = (s.src || []).concat(add[s.id]); });
})(typeof window !== 'undefined' ? window : globalThis);
