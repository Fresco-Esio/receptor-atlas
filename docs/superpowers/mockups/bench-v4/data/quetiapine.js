/* bench-v4 data: the medication bench's drug knowledge, separate from any figure or view.
 *
 * Values are medication-bench-v3.html's own (its DRUG and AFF_TARGETS), unchanged. Presentation geometry is
 * gone: node, path, sl and src coordinates belong to the figures now. What is added here:
 *   - each region carries a `source` id (the nucleus that feeds it); see BENCH.sources;
 *   - hyp (hypothalamus) carries source 'tmn'. v3 had no source for it; this is added for v4 and
 *     should be confirmed by the owner before it is treated as sourced;
 *   - BENCH.actions (verbs only; colour is a view decision), BENCH.sources (labels for the nuclei).
 *
 * Times are in hours. 168 h = 1 week. A symptom's `on` is [first, full] hours: it starts to appear at
 * on[0] and is fully built at on[1]. `via` lists the target ids that produce it; `adv: true` means the
 * drug can cause the symptom (the bench draws it as a diamond), otherwise the drug relieves it (circle).
 *
 * Organ ids (head, heart, gut, metab) are stable anchors: a body figure should carry data-organ="<id>".
 *
 * Exposes window.BENCH (or globalThis.BENCH under Node):
 *   BENCH.targets, BENCH.actions, BENCH.sources, BENCH.drugs.quetiapine
 */
(function (G) {
  const BENCH = G.BENCH = G.BENCH || {};

  /* the receptor and transporter targets, in the order the rose lays them out */
  BENCH.targets = [
    { id: 'sert', label: 'SERT' }, { id: 'net', label: 'NET' }, { id: 'dat', label: 'DAT' },
    { id: 'd2', label: 'D2' }, { id: 'd3', label: 'D3' },
    { id: '5ht1a', label: '5-HT1A' }, { id: '5ht2a', label: '5-HT2A' }, { id: '5ht2c', label: '5-HT2C' },
    { id: 'a1', label: 'α1' }, { id: 'a2', label: 'α2' },
    { id: 'b1', label: 'β1' }, { id: 'h1', label: 'H1' }, { id: 'm1', label: 'M1' }, { id: 'm3', label: 'M3' },
    { id: 'gaba_a', label: 'GABA-A' }, { id: 'mu', label: 'μ-OR' }
  ];

  /* what a drug does at a target. Verbs only: the view chooses the colour for each key. verb is used in the symptom
     sentences ("blocks reuptake at NET"); phrase, where given, is the target sentence's form ("blocks its reuptake"),
     since the target sentence takes its object as "it" and reads better that way (spec 8). */
  BENCH.actions = {
    an: { verb: 'blocks' },
    pa: { verb: 'partially activates' },
    ri: { verb: 'blocks reuptake at', phrase: 'blocks its reuptake' },
    ag: { verb: 'activates' }
  };

  /* the nuclei that feed the circuit regions. label: the full name (the group heads say "from <label>"); short: the
     abbreviation drawn beside the node on the figure, which the full name cannot fit beside (spec 5 deviation, see the report) */
  BENCH.sources = {
    lc: { label: 'locus coeruleus', short: 'LC' },
    sn: { label: 'substantia nigra', short: 'SN' },
    vta: { label: 'VTA', short: 'VTA' },
    raphe: { label: 'raphe', short: 'raphe' },
    tmn: { label: 'tuberomammillary nucleus', short: 'TMN' } /* added for v4: histamine neurons that feed the hypothalamus */
  };

  BENCH.drugs = {
    quetiapine: {
      name: 'Quetiapine',
      class: 'antipsychotic', /* the drug class picks the wall colour: bench-meta.js groundByClass maps it to an Archive room */

      /* pKi from the Cabinet (PDSP medians); curated action and dose band are provisional */
      bind: { sert: 6.0, net: 5.0, dat: 5.0, d2: 6.3, d3: 6.5, '5ht1a': 6.5, '5ht2a': 6.7, '5ht2c': 5.9, a1: 7.7, a2: 7.5, b1: 5.3, h1: 8.1, m1: 6.9, m3: 5.9 },

      /* per target: what the drug does (act, a BENCH.actions key), the dose at which it starts (from) and
         the dose at which it is at full strength (full), both in mg a day. via: a metabolite does part of
         the work. ext: the pKi that sets the petal's length in place of bind (7.6 for NET, norquetiapine's pKi; v3 gave
         no reason). The target sentence names the metabolite and this value, and gives bind after it (model.js targetRest). */
      role: {
        h1: { act: 'an', from: 25, full: 100 },
        a1: { act: 'an', from: 50, full: 300 },
        '5ht2a': { act: 'an', from: 100, full: 400 },
        '5ht2c': { act: 'an', from: 150, full: 500, via: 'norquetiapine' },
        '5ht1a': { act: 'pa', from: 150, full: 500, via: 'norquetiapine' },
        net: { act: 'ri', from: 150, full: 400, via: 'norquetiapine', ext: 7.6 },
        m1: { act: 'an', from: 300, full: 600, via: 'norquetiapine' },
        d2: { act: 'an', from: 300, full: 700 }
      },

      /* brain regions. source: the nucleus that feeds the region (BENCH.sources) */
      regions: [
        { id: 'pfc', label: 'prefrontal cortex', source: 'lc' },
        { id: 'str', label: 'dorsal striatum', source: 'sn' },
        { id: 'nac', label: 'nucleus accumbens', source: 'vta' },
        { id: 'hyp', label: 'hypothalamus', source: 'tmn' }, /* v4 addition, see the header */
        { id: 'amy', label: 'amygdala', source: 'raphe' }
      ],

      /* psychiatric symptoms: specific rating-scale items, not disorders */
      mind: [
        { id: 'dmood', label: 'Depressed mood', region: 'pfc', via: ['net', '5ht2a'], on: [168, 672] },
        { id: 'cog', label: 'Slowed thinking', region: 'pfc', via: ['m1', 'h1'], on: [2, 48], adv: true },
        { id: 'akath', label: 'Akathisia', region: 'str', via: ['d2'], on: [48, 336], adv: true },
        { id: 'hall', label: 'Hallucinations', region: 'nac', via: ['d2'], on: [168, 1008] },
        { id: 'delu', label: 'Delusions', region: 'nac', via: ['d2'], on: [336, 1008] },
        { id: 'agit', label: 'Psychomotor agitation', region: 'nac', via: ['d2', 'h1'], on: [2, 72] },
        { id: 'sleepon', label: 'Sleep onset', region: 'hyp', via: ['h1'], on: [1, 4] },
        { id: 'sleepmt', label: 'Sleep maintenance', region: 'hyp', via: ['h1', '5ht2a'], on: [1, 72] },
        { id: 'sed', label: 'Daytime sleepiness', region: 'hyp', via: ['h1'], on: [2, 24], adv: true },
        { id: 'worry', label: 'Psychic anxiety', region: 'amy', via: ['5ht1a'], on: [72, 336] }
      ],

      /* the body, secondary to the mind. organs are the anchors listed in the header. */
      organs: [
        { id: 'head', label: 'head' },
        { id: 'heart', label: 'heart and vessels' },
        { id: 'gut', label: 'gut' },
        { id: 'metab', label: 'metabolism' }
      ],
      /* the body's key groups, top to bottom as the body figure lays its anchors out (round 5: gut y 795 sits above metabolism y 897
         in figures/body-grays.js, so the gut group is numbered before metabolism). Any organ not listed follows, in organs order */
      bodyOrder: ['head', 'heart', 'gut', 'metab'],
      body: [
        { id: 'dry', label: 'Dry mouth', region: 'head', via: ['m1'], on: [3, 24], adv: true },
        { id: 'ortho', label: 'Dizziness on standing', region: 'heart', via: ['a1'], on: [1, 6], adv: true },
        { id: 'tachy', label: 'Fast heart rate', region: 'heart', via: ['a1', 'm1'], on: [3, 72], adv: true },
        { id: 'wt', label: 'Weight gain', region: 'metab', via: ['h1', '5ht2c'], on: [336, 2016], adv: true },
        { id: 'const', label: 'Constipation', region: 'gut', via: ['m1'], on: [48, 168], adv: true }
      ],

      /* Winter 2008, PMID 18294091: adult median Tmax 1.2 h, half-life about 5 h; steady state about 5 half-lives */
      pk: { tmax: 1.2, half: 5, steady: 24 }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
