// Runs inside medication-bench-v3.html (through tools/shoot.mjs --steps, action "read").
// Reads v3's own globals (S, DRUG, AFF_TARGETS, engagementAt, phaseAt, describeSym, ...) and its
// rendered DOM, and returns one JSON-serialisable object. Nothing here writes to v3.
const doses = [25, 50, 150, 300, 500, 800];
const times = [1, 24, 336, 1344];
const tIds = AFF_TARGETS.map(t => t.id);
const ALL = [...DRUG.mind, ...DRUG.body];
const SYMS = ['pending', 'arriving', 'present', 'gone', 'only-pin'];
const cap = {};

cap.targets = AFF_TARGETS.map(t => ({ id: t.id, label: t.label }));
cap.verbs = VERB;
cap.actCss = ACT;
cap.bind = DRUG.bind;
cap.role = DRUG.role;
cap.pk = DRUG.pk;
cap.name = DRUG.name;
cap.regions = DRUG.regions.map(r => ({ id: r.id, label: r.label, srcl: r.srcl || null, hasSrc: !!r.src }));
cap.organs = DRUG.organs.map(o => ({ id: o.id, label: o.label }));
cap.mind = DRUG.mind.map(s => ({ id: s.id, label: s.label, region: s.region, via: s.via, on: s.on, adv: !!s.adv }));
cap.body = DRUG.body.map(s => ({ id: s.id, label: s.label, region: s.region, via: s.via, on: s.on, adv: !!s.adv }));

// engagement and ring/petal geometry (v3 px and pKi helpers)
cap.engagement = {};
for (const d of doses) cap.engagement[d] = Object.fromEntries(tIds.map(id => [id, engagementAt(id, d)]));
cap.rose = {
  R0, RMAX, PMIN, PMAX, FLOOR,
  petalV: [null, 0, 3, 5, 5.5, 6, 7, 7.6, 8, 9, 9.8, 10].map(p => ({ p, v: petalV(p) })),
  ringR: [5, 6, 7, 8, 9, 9.8].map(p => ({ p, r: ringR(p) })),
  roseR: [],
};
for (const id of tIds) {
  if (!DRUG.role[id]) continue;
  for (const e of [0, 0.35, 0.5, 0.8, 1]) cap.rose.roseR.push({ id, e, r: roseR({ id }, e) });
}
cap.layout = LAYOUT.map(s => ({ id: s.id, center: s.center, half: s.half }));
cap.labelOp = labels.map(l => ({ id: l.dataset.t, op: +l.dataset.op }));

// time axis and curve
cap.time = {
  xOf: [1, 1.2, 2, 5, 24, 72, 168, 336, 1000, 1344].map(h => ({ h, v: xOf(h) })),
  hOf: [0, 123, 500, 807, 1000].map(v => ({ v, h: hOf(v) })),
  vOf: [1, 24, 336, 1344].map(h => ({ h, v: vOf(h) })),
  fmtSpan: [1, 4, 12, 23, 24, 36, 72, 167, 168, 336, 672, 1344].map(h => ({ h, s: fmtSpan(h) })),
  fmtTime: [0.5, 1, 1.2, 1.5, 2, 5, 12, 23.9, 24, 30, 47, 48, 72, 167, 168, 336, 504, 1344].map(h => ({ h, s: fmtTime(h) })),
};
cap.conc = { CM, pts: PTS.map(p => [p[0], p[1]]), raw: [1, 24, 100, 336, 1344].map(h => ({ h, c: conc(h) })) };

// sentences that do not depend on state
cap.targetSentences = AFF_TARGETS.map(t => ({ id: t.id, s: describeTarget(t.id, true) }));

// DOM strings that are fixed for the drug
cap.rosekey = document.querySelector('#rosekey').textContent;
cap.ticks = {
  time: [...document.querySelectorAll('#time-ticks span')].map(s => s.textContent),
  dose: [...document.querySelectorAll('#dose-ticks span')].map(s => s.textContent),
  pk: [...document.querySelectorAll('#pkl span')].map(s => s.textContent),
};

function domSnapshot() {
  const rows = {};
  document.querySelectorAll('.sym[data-s]').forEach(li => {
    const now = li.querySelector('.mk.now'), pin = li.querySelector('.mk.pin');
    const mk = svg => ({ absent: svg.classList.contains('absent'), live: svg.classList.contains('live'), scale: svg.querySelector('.lvl').style.transform });
    rows[li.dataset.s] = {
      cls: SYMS.find(c => li.classList.contains(c)) || null,
      col: li.style.getPropertyValue('--c'),
      now: mk(now), pin: mk(pin),
    };
  });
  const regions = {};
  [...DRUG.regions, ...DRUG.organs].forEach(r => {
    regions[r.id] = { lit: r.g.classList.contains('lit'), stroke: r.glow.style.stroke, empty: r.li ? r.li.classList.contains('empty') : null };
  });
  return {
    rows, regions,
    doseRead: document.querySelector('#dose-read').textContent,
    timeRead: document.querySelector('#time-read').textContent,
    doseAria: document.querySelector('#dose').getAttribute('aria-valuetext'),
    timeAria: document.querySelector('#time').getAttribute('aria-valuetext'),
    pinBtn: document.querySelector('#pin').textContent,
    comparing: document.querySelector('#page').classList.contains('comparing'),
    cols: [...document.querySelectorAll('#col-pin,#col-now,.cols .unit')].map(s => s.textContent),
  };
}

// state-dependent values, computed from v3's own functions, and the DOM after render()
cap.states = [];
for (const d of doses) for (const t of times) {
  S.dose = d; S.t = t; S.pin = null;
  const row = {};
  for (const s of ALL) row[s.id] = { phase: phaseAt(s, d), built: built(s), colour: colorAt(s, d), sym: describeSym(s) };
  render({ noRose: true });
  cap.states.push({ dose: d, t, pin: null, model: row, dom: domSnapshot() });
}
for (const d of doses) for (const p of doses) {
  if (p === d) continue;
  for (const t of times) {
    S.dose = d; S.t = t; S.pin = p;
    const row = {};
    for (const s of ALL) {
      const ph = phaseAt(s, d), pp = phaseAt(s, p);
      row[s.id] = { phase: ph, pinPhase: pp, built: built(s), colour: colorAt(s, ph !== 'off' ? d : p), sym: describeSym(s) };
    }
    render({ noRose: true });
    cap.states.push({ dose: d, t, pin: p, model: row, dom: domSnapshot() });
  }
}
S.dose = 300; S.t = 336; S.pin = null; render({ noRose: true });

// traces: v3's own trace() with real DOM nodes, then its focus sets and detail line
cap.traces = [];
const traceStates = [[300, 336, null], [50, 24, null], [800, 1344, null], [150, 1, 300], [500, 336, 150], [25, 1, 800]];
for (const [d, t, p] of traceStates) {
  S.dose = d; S.t = t; S.pin = p; render({ noRose: true });
  const snap = () => ({ focusTargets: focus ? [...focus.t] : null, focusSymptoms: focus ? [...focus.s] : null, focusRegions: focus ? [...focus.r] : null, detail: document.querySelector('#detail').innerHTML });
  for (const id of tIds) {
    trace(document.querySelector(`.axis-label[data-t="${id}"]`));
    cap.traces.push({ kind: 'target', id, dose: d, t, pin: p, ...snap() });
  }
  for (const s of ALL) {
    trace(document.querySelector(`[data-s="${s.id}"]`));
    cap.traces.push({ kind: 'symptom', id: s.id, dose: d, t, pin: p, ...snap() });
  }
  trace(null);
}
S.dose = 300; S.t = 336; S.pin = null; render({ noRose: true });

// readouts: v3's own formatting after a change of slider value
cap.readouts = [];
for (const d of [25, 200, 300, 800]) for (const t of [1, 2, 5, 24, 48, 72, 168, 336, 672, 1344]) {
  S.dose = d; S.t = t; S.pin = null; render({ noRose: true });
  cap.readouts.push({ dose: d, t, doseRead: document.querySelector('#dose-read').textContent, timeRead: document.querySelector('#time-read').textContent, doseAria: document.querySelector('#dose').getAttribute('aria-valuetext'), timeAria: document.querySelector('#time').getAttribute('aria-valuetext') });
}
S.dose = 300; S.t = 336; S.pin = null; render({ noRose: true });

/* the Compare button's text is set by its click handler, so click it: on, then off */
cap.pinButton = [];
for (const d of [25, 150, 300, 800]) {
  S.dose = d; S.t = 336; S.pin = null; render({ noRose: true });
  const btn = document.querySelector('#pin');
  btn.click();
  const on = { dose: d, pin: S.pin, text: btn.textContent, pressed: btn.getAttribute('aria-pressed') };
  btn.click();
  const off = { text: btn.textContent, pressed: btn.getAttribute('aria-pressed'), pin: S.pin };
  cap.pinButton.push({ on, off });
}
S.dose = 300; S.t = 336; S.pin = null; render({ noRose: true });

cap.dataCheck = { v3Labels: DRUG.regions.map(r => r.label), defaults: { dose: 300, t: 336 } };
return cap;
