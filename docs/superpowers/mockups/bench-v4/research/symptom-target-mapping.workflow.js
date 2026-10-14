export const meta = {
  name: 'symptom-target-mapping',
  description: 'Map each receptor action to specific, sourced target symptoms and side effects; verify adversarially; build one symptom vocabulary',
  phases: [
    { title: 'Map', detail: 'one researcher per receptor cluster, PubMed-sourced' },
    { title: 'Verify', detail: 'a skeptic per cluster tries to refute each mapping' },
    { title: 'Synthesize', detail: 'unified symptom vocabulary, regions, quetiapine dose bands' },
    { title: 'Critique', detail: 'completeness check against the 13 pilot drugs' },
  ],
}

const PUBMED = 'ToolSearch query "select:mcp__33725daa-d383-4da3-ac52-c149caf0f01e__search_articles,mcp__33725daa-d383-4da3-ac52-c149caf0f01e__get_article_metadata,mcp__33725daa-d383-4da3-ac52-c149caf0f01e__get_full_text_article,mcp__33725daa-d383-4da3-ac52-c149caf0f01e__lookup_article_by_citation,mcp__33725daa-d383-4da3-ac52-c149caf0f01e__find_related_articles" (max_results 5)'

const CONTEXT = `CONTEXT. The Receptor Atlas (O:\\Receptor Museum\\atlas-app, a psychopharmacology reference) is adding a medication page: pick a drug, see its receptor targets, and see which SPECIFIC psychiatric symptoms each target action acts on, plus side effects. The owner (a psychiatry resident) rejected labels like "mania", "anxiety" or "psychosis" as targets: those are whole disorders. The page must show that particular aspects of a syndrome are targeted by particular actions at particular receptors (e.g. D2 blockade in the mesolimbic pathway acts on hallucinations and delusions; H1 blockade acts on sleep onset; 5-HT1A partial agonism on psychic anxiety/worry). The Atlas's rule is that accuracy outranks the exhibit: a claim the evidence cannot support does not ship. This is READ-ONLY research: do not create or modify any files.

GRANULARITY RULE. A "symptom" is a specific clinical feature at the level of a mental-status-exam finding or a standard rating-scale item (PANSS, YMRS, MADRS, HAM-D, HAM-A, CAPS, ADHD-RS, COWS, etc.), e.g. "hallucinations", "delusions", "psychomotor agitation", "pressured speech", "decreased need for sleep", "irritability", "psychic anxiety", "somatic anxiety", "panic attacks", "intrusive memories", "nightmares", "hyperarousal", "anhedonia", "low energy", "psychomotor retardation", "suicidal ideation", "inattention", "impulsivity", "hyperactivity", "craving", "sleep onset", "sleep maintenance", "early waking", "appetite", "rumination", "obsessions". Never use a disorder name as the symptom. Put the parent syndrome in "domain".

ATTRIBUTION RULE. Each effect must be attributed to the specific ACTION at the specific TARGET (not to a drug as a whole). If the evidence only shows a drug works on a symptom without isolating the mechanism, say so in the rationale and lower the strength.

SOURCING RULE. Load the PubMed tools with ${PUBMED}. Every PMID or DOI you report MUST come from a tool result in this session, never from memory. Record honestly how deeply you read each source: full_text (via get_full_text_article, available for PMC articles), abstract, or not_read (e.g. a textbook locus such as Stahl's Essential Psychopharmacology, which you may cite by chapter but cannot verify). Prefer recent reviews and PET/clinical studies. Read the source at the depth you record before relying on it.

STRENGTH. established = replicated clinical evidence or textbook consensus with clinical support; probable = sound mechanism plus some clinical evidence; emerging = preclinical or single-study.`

const EFFECT = {
  type: 'object',
  properties: {
    kind: { type: 'string', enum: ['therapeutic', 'adverse_psychiatric', 'physical'] },
    symptom: { type: 'string', description: 'specific clinical feature, max 4 words, never a disorder name' },
    domain: { type: 'string', description: 'parent syndrome or system, e.g. psychosis, mania, depression, anxiety, trauma, sleep, attention, reward/substance use, cognition, motor, autonomic, metabolic, endocrine, gastrointestinal' },
    scale_anchor: { type: 'string', description: 'rating-scale item if one exists (e.g. "PANSS P3 hallucinatory behaviour", "YMRS item 4 sleep"), else "none"' },
    circuit: { type: 'string', description: 'circuit or region it acts through, e.g. "mesolimbic: VTA to nucleus accumbens", or "peripheral: bladder"' },
    onset: { type: 'string', description: 'usual time to appear, e.g. "hours", "1-2 weeks"' },
    strength: { type: 'string', enum: ['established', 'probable', 'emerging'] },
    rationale: { type: 'string' },
    sources: { type: 'array', items: { type: 'object', properties: {
      citation: { type: 'string' }, pmid: { type: 'string' }, doi: { type: 'string' },
      read: { type: 'string', enum: ['full_text', 'abstract', 'not_read'] },
      supports: { type: 'string', description: 'what this source says that supports the claim' },
    }, required: ['citation', 'read', 'supports'] } },
  },
  required: ['kind', 'symptom', 'domain', 'circuit', 'onset', 'strength', 'rationale', 'sources'],
}
const MAP_SCHEMA = {
  type: 'object',
  properties: {
    mappings: { type: 'array', items: { type: 'object', properties: {
      target: { type: 'string' }, action: { type: 'string' },
      effects: { type: 'array', items: EFFECT },
      notes: { type: 'string' },
    }, required: ['target', 'action', 'effects'] } },
  },
  required: ['mappings'],
}
const VERDICT_SCHEMA = {
  type: 'object',
  properties: {
    verdicts: { type: 'array', items: { type: 'object', properties: {
      target: { type: 'string' }, action: { type: 'string' }, symptom: { type: 'string' },
      verdict: { type: 'string', enum: ['keep', 'revise', 'drop'] },
      revised_symptom: { type: 'string' }, revised_strength: { type: 'string', enum: ['established', 'probable', 'emerging'] },
      source_check: { type: 'string', enum: ['verified', 'pmid_mismatch', 'unsupported', 'book_only', 'no_source'] },
      reason: { type: 'string' },
    }, required: ['target', 'action', 'symptom', 'verdict', 'source_check', 'reason'] } },
  },
  required: ['verdicts'],
}

const CLUSTERS = [
  { key: 'dopamine-receptors', brief: 'Dopamine D2 antagonism (haloperidol; quetiapine at higher doses), D2 partial agonism (aripiprazole, brexpiprazole), and D3 (cariprazine). Cover each pathway separately: mesolimbic (positive symptoms, agitation/excitement, manic features), mesocortical (negative/cognitive symptoms and how antagonism can worsen them), nigrostriatal (parkinsonism, dystonia, akathisia, tardive dyskinesia), tuberoinfundibular (prolactin). Include what partial agonism changes (akathisia, activation).' },
  { key: 'dopamine-norepinephrine-transport', brief: 'DAT and NET inhibition or release: methylphenidate, amphetamine (release), bupropion (NDRI), atomoxetine (NET), and NET inhibition from venlafaxine at higher doses and from norquetiapine. Symptoms: inattention, impulsivity, hyperactivity, low energy, fatigue, psychomotor retardation, anhedonia, motivation, smoking craving; adverse: insomnia, appetite loss, anxiety/jitteriness, irritability, psychosis risk, tachycardia, BP, sweating, seizure threshold (bupropion).' },
  { key: 'serotonin-transport', brief: 'SERT inhibition (sertraline, escitalopram, fluoxetine, venlafaxine, duloxetine). Target symptoms: depressed mood, guilt, worry/psychic anxiety, panic attacks, obsessions and compulsions, intrusive memories/hyperarousal in PTSD, irritability, emotional reactivity; adverse effects mediated by downstream receptor stimulation (5-HT2A/2C: early jitteriness/insomnia, sexual dysfunction, apathy/emotional blunting; 5-HT3: nausea, GI), bleeding (platelet SERT), hyponatremia, activation/suicidality warnings, discontinuation symptoms.' },
  { key: 'serotonin-receptors', brief: '5-HT1A partial agonism (buspirone, aripiprazole, norquetiapine, vilazodone, vortioxetine); 5-HT2A antagonism (quetiapine, trazodone, mirtazapine, atypical antipsychotics, pimavanserin as inverse agonist: hallucinations in Parkinson disease psychosis; slow-wave sleep, sleep maintenance; reduced EPS); 5-HT2C antagonism (mirtazapine, quetiapine via norquetiapine, agomelatine: appetite/weight, mood, sleep); 5-HT3 antagonism (mirtazapine, vortioxetine: nausea).' },
  { key: 'adrenergic-receptors', brief: 'Alpha-1 antagonism (prazosin, trazodone, quetiapine: trauma nightmares, sleep, orthostasis, priapism with trazodone), alpha-2A agonism (guanfacine, clonidine: inattention, impulsivity, hyperactivity, emotional reactivity, opioid-withdrawal autonomic symptoms, sedation, hypotension, rebound hypertension), alpha-2 antagonism (mirtazapine: increased NE/5-HT release), and beta blockade (propranolol: akathisia, performance anxiety somatic symptoms, tremor).' },
  { key: 'histamine-muscarinic', brief: 'H1 antagonism (quetiapine at low dose, mirtazapine at low dose, trazodone, low-dose doxepin, hydroxyzine, diphenhydramine): sleep onset, sleep maintenance, somatic/acute anxiety (hydroxyzine), appetite and weight gain, daytime sedation, cognitive slowing. Muscarinic M1/M3 antagonism (TCAs, clozapine, olanzapine, quetiapine via norquetiapine, benztropine): relief of drug-induced parkinsonism/dystonia (benztropine), cognitive impairment/delirium, dry mouth, constipation, urinary retention, blurred vision, tachycardia; and scopolamine/muscarinic antagonism antidepressant signal.' },
  { key: 'gaba-a', brief: 'GABA-A positive allosteric modulation (alprazolam, lorazepam, clonazepam, diazepam; Z-drugs zolpidem; also brexanolone/zuranolone neurosteroids). Target symptoms: panic attacks, acute anxiety, somatic anxiety, agitation, catatonia (lorazepam challenge), alcohol-withdrawal tremor/seizures/autonomic hyperactivity, sleep onset, akathisia; adverse: sedation, anterograde amnesia, psychomotor impairment, falls, respiratory depression with opioids, paradoxical disinhibition, tolerance, dependence and withdrawal (rebound anxiety, insomnia, seizures).' },
  { key: 'mu-opioid', brief: 'Mu-opioid full agonism (methadone, morphine), partial agonism (buprenorphine), and antagonism (naltrexone, naloxone). Target symptoms: opioid craving, withdrawal symptoms (COWS items), pain; buprenorphine antidepressant/anti-suicidal signal; naltrexone on alcohol craving/heavy drinking and reward; adverse: respiratory depression (and the buprenorphine ceiling), sedation, miosis, constipation, nausea, hypogonadism, QTc (methadone), precipitated withdrawal.' },
  { key: 'nmda', brief: 'NMDA antagonism (ketamine, esketamine; memantine; dextromethorphan with bupropion). Target symptoms: depressed mood with rapid onset, suicidal ideation, anhedonia; memantine on cognition in Alzheimer disease; adverse: dissociation/derealization, perceptual disturbances, transient BP rise, sedation, abuse potential, cystitis with chronic recreational use.' },
]

phase('Map')
const results = await pipeline(
  CLUSTERS,
  c => agent(`${CONTEXT}

YOUR CLUSTER: ${c.brief}

Produce one mapping per (target, action) pair in this cluster. For each, list 4 to 10 effects spanning therapeutic, adverse_psychiatric and physical kinds, each at the granularity above, each sourced. Prefer depth on the high-yield, clinically decisive effects over a long list of weak ones. Return the structured result.`,
    { label: `map:${c.key}`, phase: 'Map', schema: MAP_SCHEMA }),
  (mapped, c) => mapped && agent(`${CONTEXT}

You are an adversarial reviewer. Another researcher produced the mappings below for the ${c.key} cluster. Try to REFUTE each effect. For every effect:
1. Source check: use get_article_metadata (or lookup_article_by_citation) to confirm each PMID/DOI exists and that its title/abstract actually supports the stated claim. A PMID that resolves to a different paper is pmid_mismatch. A textbook-only claim is book_only.
2. Granularity: is the symptom a specific feature (not a disorder name)? If not, revise it.
3. Attribution: is the effect genuinely attributable to THIS action at THIS target, rather than to the drug as a whole or to another target it hits?
4. Strength: is the stated strength justified?
Default to revise or drop when you are uncertain. Return one verdict per effect.

MAPPINGS:
${JSON.stringify(mapped.mappings, null, 1)}`,
    { label: `verify:${c.key}`, phase: 'Verify', schema: VERDICT_SCHEMA })
      .then(v => ({ cluster: c.key, mapped, verdicts: v ? v.verdicts : null })),
)

const cleaned = []
const stats = { kept: 0, revised: 0, dropped: 0, unverified: 0, clusters_failed: [] }
// Verifiers paraphrase target/action strings, so match on the symptom within the cluster:
// exact normalized symptom first, then containment, then position when the counts line up.
const norm = x => String(x || '').toLowerCase().replace(/\([^)]*\)/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
for (const r of results) {
  if (!r || !r.mapped) { stats.clusters_failed.push(r ? r.cluster : 'unknown'); continue }
  const vs = r.verdicts || []
  const used = new Set()
  const flatCount = r.mapped.mappings.reduce((n, m) => n + m.effects.length, 0)
  let pos = -1
  const pick = (e) => {
    pos++
    const s = norm(e.symptom)
    let i = vs.findIndex((x, k) => !used.has(k) && norm(x.symptom) === s)
    if (i < 0) i = vs.findIndex((x, k) => !used.has(k) && norm(x.symptom) && (norm(x.symptom).includes(s) || s.includes(norm(x.symptom))))
    if (i < 0 && vs.length === flatCount && !used.has(pos)) i = pos
    if (i < 0) return null
    used.add(i)
    return vs[i]
  }
  for (const m of r.mapped.mappings) {
    const effects = []
    for (const e of m.effects) {
      const v = pick(e)
      if (!v) { stats.unverified++; effects.push({ ...e, verification: 'not verified' }); continue }
      if (v.verdict === 'drop') { stats.dropped++; continue }
      if (v.verdict === 'revise') stats.revised++; else stats.kept++
      effects.push({ ...e,
        symptom: v.revised_symptom || e.symptom,
        strength: v.revised_strength || e.strength,
        verification: `${v.verdict} (${v.source_check}): ${v.reason}` })
    }
    cleaned.push({ cluster: r.cluster, target: m.target, action: m.action, notes: m.notes || '', effects })
  }
}
log(`Verified mappings: ${stats.kept} kept, ${stats.revised} revised, ${stats.dropped} dropped, ${stats.unverified} unverified; failed clusters: ${stats.clusters_failed.join(', ') || 'none'}`)

const SYN_SCHEMA = {
  type: 'object',
  properties: {
    vocabulary: { type: 'array', items: { type: 'object', properties: {
      id: { type: 'string' }, label: { type: 'string', description: 'display label, 1-3 words, sentence case' },
      kind: { type: 'string', enum: ['therapeutic', 'adverse_psychiatric', 'physical'] },
      domain: { type: 'string' }, region: { type: 'string' }, scale_anchors: { type: 'string' },
      definition: { type: 'string', description: 'one plain sentence' },
    }, required: ['id', 'label', 'kind', 'domain', 'region', 'definition'] } },
    regions: { type: 'array', items: { type: 'object', properties: {
      id: { type: 'string' }, label: { type: 'string' }, carries: { type: 'string' },
    }, required: ['id', 'label', 'carries'] } },
    mappings: { type: 'array', items: { type: 'object', properties: {
      target: { type: 'string' }, action: { type: 'string' }, symptom_id: { type: 'string' },
      direction: { type: 'string', enum: ['relieves', 'causes', 'worsens'] },
      strength: { type: 'string' }, onset: { type: 'string' }, sources: { type: 'array', items: { type: 'string' } },
    }, required: ['target', 'action', 'symptom_id', 'direction', 'strength', 'sources'] } },
    quetiapine: { type: 'object', properties: {
      dose_bands: { type: 'array', items: { type: 'object', properties: {
        target: { type: 'string' }, action: { type: 'string' }, engaged_from_mg: { type: 'number' }, full_by_mg: { type: 'number' },
        via: { type: 'string', description: 'parent or norquetiapine' }, basis: { type: 'string' }, sources: { type: 'array', items: { type: 'string' } },
      }, required: ['target', 'action', 'engaged_from_mg', 'basis', 'sources'] } },
      symptoms: { type: 'array', items: { type: 'object', properties: {
        symptom_id: { type: 'string' }, via: { type: 'array', items: { type: 'string' } },
        direction: { type: 'string' }, onset_hours_from: { type: 'number' }, onset_hours_to: { type: 'number' },
      }, required: ['symptom_id', 'via', 'direction', 'onset_hours_from', 'onset_hours_to'] } },
      pk: { type: 'object', properties: {
        tmax_h: { type: 'number' }, half_life_h: { type: 'number' }, norquetiapine_half_life_h: { type: 'number' }, sources: { type: 'array', items: { type: 'string' } },
      } },
    } },
    open_questions: { type: 'array', items: { type: 'string' } },
  },
  required: ['vocabulary', 'regions', 'mappings', 'quetiapine', 'open_questions'],
}

phase('Synthesize')
const synthesis = await agent(`${CONTEXT}

Below are verified receptor-action to symptom mappings from nine research clusters (each effect carries a verification note from an adversarial reviewer). Build the content model the medication page will run on:

1. vocabulary: ONE consistent list of symptoms and side effects. Merge duplicates and near-duplicates across clusters ("worry" vs "psychic anxiety": pick one label, keep the scale anchors). Display labels must be 1-3 words, sentence case, specific (never a disorder name). Aim for a vocabulary a learner can scan: roughly 30-50 entries total. Drop anything whose only support was unverified or book_only unless it is textbook-consensus, and say so in open_questions.
2. regions: the brain regions (plus "periphery" entries for organ systems) the vocabulary needs, each with what it carries. Keep the brain set small enough for one sagittal schematic: prefer prefrontal cortex, nucleus accumbens/ventral striatum, dorsal striatum, amygdala, hippocampus, hypothalamus, thalamus, pituitary, brainstem nuclei (VTA, substantia nigra, locus coeruleus, raphe), area postrema, plus periphery.
3. mappings: every (target, action, symptom_id) edge with direction relieves/causes/worsens, strength, onset and source PMIDs/DOIs carried through.
4. quetiapine: dose bands for each target (engaged_from_mg, full_by_mg, whether the parent drug or norquetiapine carries it), sourced with PubMed (load tools via ${PUBMED}; PET occupancy and norquetiapine pharmacology studies). Then the quetiapine symptom list drawn from the vocabulary, with which targets carry each, direction and onset window in hours. Then quetiapine PK (Tmax, half-life of parent and norquetiapine), sourced. Every PMID must come from a tool result in this session.
5. open_questions: anything contested, thin, or that the owner must decide.

VERIFIED MAPPINGS:
${JSON.stringify(cleaned, null, 1)}`,
  { label: 'synthesize', phase: 'Synthesize', schema: SYN_SCHEMA })

phase('Critique')
const critique = synthesis && await agent(`${CONTEXT}

You are a completeness critic for this content model. The pilot set of medications is: sertraline, venlafaxine, bupropion, mirtazapine, trazodone, haloperidol, aripiprazole, quetiapine, methylphenidate, guanfacine, alprazolam, buprenorphine, ketamine. For each pilot drug, check that its principal clinical target symptoms and its most decisive side effects can be expressed with this vocabulary and these mappings, attributed to the right target action. Also flag: labels that are still disorder-level, duplicates, mappings that contradict pharmacology, regions missing for a vocabulary entry, and any quetiapine dose band or PK value that looks wrong. Return a list of gaps, most important first.

CONTENT MODEL:
${JSON.stringify(synthesis, null, 1)}`,
  { label: 'critique', phase: 'Critique', schema: { type: 'object', properties: { gaps: { type: 'array', items: { type: 'object', properties: {
    gap: { type: 'string' }, drug: { type: 'string' }, severity: { type: 'string', enum: ['high', 'medium', 'low'] }, fix: { type: 'string' },
  }, required: ['gap', 'severity', 'fix'] } } }, required: ['gaps'] } })

return { stats, synthesis, critique, cleaned }
