// Parity test: bench-v4 data + model against values captured from medication-bench-v3.html itself.
// Run: node bench-v4/model.test.mjs   (Node 18+, no dependencies)
//
// The capture (bench-v4/parity/v3-capture.json) was produced by parity/capture-v3.read.js, run inside v3 through
// tools/shoot.mjs. It holds v3's own engagementAt/phaseAt/built/colorAt/describeSym/describeTarget/trace/
// roseR/petalV/ringR/LAYOUT/xOf/hOf/conc results and v3's rendered DOM (row classes, mark classes, region classes,
// readouts, aria values, tick and key text) for 144 states and 186 trace states.
import { readFileSync } from 'node:fs';
import { runInThisContext } from 'node:vm';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const HERE = dirname(fileURLToPath(import.meta.url));
const load = (rel) => runInThisContext(readFileSync(join(HERE, rel), 'utf8'), { filename: rel });
load('data/quetiapine.js');
load('model.js');

const M = globalThis.BenchModel;
const B = globalThis.BENCH;
const D = B.drugs.quetiapine;
const cap = JSON.parse(readFileSync(join(HERE, 'parity/v3-capture.json'), 'utf8'));
const SYMS = [...D.mind, ...D.body];
const CSS_TO_KEY = Object.fromEntries(Object.entries(cap.actCss).map(([k, v]) => [v, k]));
const cssOf = key => cap.actCss[key];
const counts = { data: 0, engagement: 0, states: 0, dom: 0, sentences: 0, traces: 0, readouts: 0, rose: 0, time: 0, snapshot: 0 };
const eq = (a, b, msg) => { assert.deepStrictEqual(a, b, msg); };
const near = (a, b, tol, msg) => {
  assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${msg}: got ${a}, v3 ${b}`);
};
const sorted = a => (a == null ? null : [...a].sort());

test('data: values are v3 values, geometry removed, v4 additions marked', () => {
  eq(B.targets, cap.targets.map(t => ({ id: t.id, label: t.label })), 'targets');
  for (const k of Object.keys(cap.verbs)) eq(B.actions[k].verb, cap.verbs[k], `verb ${k}`);
  eq(Object.keys(B.actions).sort(), Object.keys(cap.verbs).sort(), 'action keys');
  eq(D.name, cap.name, 'name');
  for (const id of Object.keys(cap.bind)) eq(D.bind[id], cap.bind[id], `bind ${id}`);
  eq(Object.keys(D.bind).sort(), Object.keys(cap.bind).sort(), 'bind keys');
  eq(D.role, cap.role, 'role');
  eq(D.pk, cap.pk, 'pk');
  eq(D.regions.map(r => [r.id, r.label]), cap.regions.map(r => [r.id, r.label]), 'region ids and labels');
  for (const r of D.regions) {
    const v3 = cap.regions.find(x => x.id === r.id);
    if (v3.hasSrc) eq(B.sources[r.source].label, v3.srcl, `source label for ${r.id}`);
    else eq(r.source, 'tmn', 'hyp source is the v4 addition (tmn)');
  }
  eq(D.organs.map(o => [o.id, o.label]), cap.organs.map(o => [o.id, o.label]), 'organ ids and labels');
  eq(D.mind.map(s => ({ id: s.id, label: s.label, region: s.region, via: s.via, on: s.on, adv: !!s.adv })), cap.mind, 'mind');
  eq(D.body.map(s => ({ id: s.id, label: s.label, region: s.region, via: s.via, on: s.on, adv: !!s.adv })), cap.body, 'body');
  const GEOMETRY = ['node', 'path', 'sl', 'src', 'srcl', 'x', 'y', 'g', 'li'];
  for (const o of [...D.regions, ...D.organs, ...SYMS]) for (const k of GEOMETRY) assert.ok(!(k in o), `geometry key ${k} on ${o.id}`);
  counts.data = 1;
});

test('engagement: engagementAt and engagedAt match v3 at every dose', () => {
  for (const dose of Object.keys(cap.engagement)) {
    for (const id of Object.keys(cap.engagement[dose])) {
      const want = cap.engagement[dose][id];
      eq(M.engagementAt(D, id, +dose), want, `engagementAt ${id} @${dose}`);
      eq(M.engagedAt(D, id, +dose), want > 0, `engagedAt ${id} @${dose}`);
      counts.engagement++;
    }
  }
});

test('states: phase, build, colour key and sentence match v3 for every state and pinned pair', () => {
  for (const st of cap.states) {
    const state = { dose: st.dose, t: st.t, pin: st.pin };
    for (const s of SYMS) {
      const row = st.model[s.id];
      eq(M.phaseAt(D, s.id, st.dose, st.t), row.phase, `phase ${s.id} ${JSON.stringify(state)}`);
      eq(M.built(s, st.t), row.built, `built ${s.id} t=${st.t}`);
      eq(M.describeSym(D, s.id, state), row.sym, `sentence ${s.id} ${JSON.stringify(state)}`);
      eq(cssOf(M.symptomColourKey(D, s.id, state)), row.colour, `row colour ${s.id} ${JSON.stringify(state)}`);
      if (st.pin != null) eq(M.phaseAt(D, s.id, st.pin, st.t), row.pinPhase, `pinPhase ${s.id}`);
      counts.states++;
    }
  }
});

test('DOM: row classes, marks, region lighting and colours match v3 rendered output', () => {
  for (const st of cap.states) {
    const state = { dose: st.dose, t: st.t, pin: st.pin };
    for (const s of SYMS) {
      const got = st.dom.rows[s.id];
      eq(M.symptomState(D, s.id, state), got.cls, `row class ${s.id} ${JSON.stringify(state)}`);
      eq(cssOf(M.symptomColourKey(D, s.id, state)), got.col, `row --c ${s.id} ${JSON.stringify(state)}`);
      const mk = M.markState(D, s.id, state);
      for (const which of ['now', 'pin']) {
        eq(mk[which].absent, got[which].absent, `${which} absent ${s.id}`);
        eq(mk[which].live, got[which].live, `${which} live ${s.id}`);
        const want = got[which].absent ? 0 : mk[which].fill;
        near(parseFloat(got[which].scale.slice(7)), want, 1e-3, `${which} fill ${s.id}`);
      }
      counts.dom++;
    }
    const anchors = [...D.regions, ...D.organs];
    for (const a of anchors) {
      const got = st.dom.regions[a.id];
      const m = M.anchorState(D, a.id, state);
      eq(m.lit, got.lit, `lit ${a.id} ${JSON.stringify(state)}`);
      eq(m.empty, got.empty, `empty ${a.id} ${JSON.stringify(state)}`);
      eq(m.colourKey ? cssOf(m.colourKey) : 'var(--brass)', got.stroke, `stroke ${a.id}`);
      counts.dom++;
    }
  }
});

test('compare: the pinned-dose readouts and column text match v3', () => {
  for (const st of cap.states) {
    const state = { dose: st.dose, t: st.t, pin: st.pin };
    const snap = M.snapshot(D, state);
    eq(st.dom.comparing, st.pin != null, 'comparing class');
    eq(st.dom.doseRead, `${st.dose}mg a day`, 'dose readout');
    eq(st.dom.timeRead, `${snap.timeReadout.value}${snap.timeReadout.label}`, `time readout ${st.t}`);
    eq(st.dom.doseAria, M.doseValueText(st.dose), 'dose aria');
    eq(st.dom.timeAria, M.timeValueText(st.t), 'time aria');
    if (st.pin != null) {
      eq(st.dom.cols[0], String(st.pin), 'pin column');
      eq(st.dom.cols[1], String(st.dose), 'now column');
      eq(st.dom.cols[2], M.compareUnit(st.t), 'compare unit');
    }
    counts.dom++;
  }
});

test('compare button: pinLabel and aria-pressed match v3 click behaviour', () => {
  for (const { on, off } of cap.pinButton) {
    eq(on.pin, on.dose, 'click pins the current dose');
    eq(on.text, M.pinLabel(on.dose), `label when pinned at ${on.dose}`);
    eq(on.pressed, 'true', 'pressed when pinned');
    eq(off.pin, null, 'second click clears');
    eq(off.text, M.pinLabel(null), 'label when not comparing');
    eq(off.pressed, 'false', 'not pressed when clear');
    counts.dom++;
  }
});

/* the deliberate wording changes from v3, each named here and nowhere else. Every other target sentence, and every trace
   detail, is still checked against v3 unchanged.
   - spec 8 (round 3): the reuptake target reads "blocks its reuptake", not "blocks reuptake at it".
   - round 4: the NET sentence names norquetiapine and the pKi its petal is drawn at (7.6), and gives quetiapine's own
     pKi (5.0) after it, so the sentence agrees with the drawn length (v3 printed "Binding pKi 5.0" against a 7.6 petal). */
const v4Wording = s => s.replace('blocks reuptake at it', 'blocks its reuptake')
  .replace('mostly through norquetiapine. Binding pKi 5.0.', 'mostly through norquetiapine, pKi 7.6; quetiapine itself 5.0.');

test('sentences: describeTarget matches v3 for every target (reuptake as v4 words it)', () => {
  for (const s of cap.targetSentences) {
    eq(M.describeTarget(D, s.id), v4Wording(s.s), `describeTarget ${s.id}`);
    counts.sentences++;
  }
});

test('traces: focus sets and detail line match v3 trace() for targets and symptoms', () => {
  for (const tr of cap.traces) {
    const state = { dose: tr.dose, t: tr.t, pin: tr.pin };
    const ref = tr.kind === 'target' ? { target: tr.id } : { symptom: tr.id };
    const got = M.traceFor(D, ref, state);
    const label = `${tr.kind} ${tr.id} ${JSON.stringify(state)}`;
    if (got == null) {
      eq(tr.focusTargets, null, `${label}: no focus`);
      eq(tr.detail, '', `${label}: detail cleared`);
    } else {
      eq(sorted(got.targets), sorted(tr.focusTargets), `${label}: targets`);
      eq(sorted(got.symptoms), sorted(tr.focusSymptoms), `${label}: symptoms`);
      eq(sorted(got.anchors), sorted(tr.focusRegions), `${label}: anchors`);
      eq(got.detail, v4Wording(tr.detail), `${label}: detail`);
    }
    counts.traces++;
  }
});

test('readouts: dose and time readouts match v3 DOM for each slider value', () => {
  for (const r of cap.readouts) {
    const ro = M.timeReadout(r.t);
    eq(r.doseRead, `${r.dose}mg a day`, `dose read ${r.dose}`);
    eq(r.timeRead, `${ro.value}${ro.label}`, `time read ${r.t}`);
    eq(r.doseAria, M.doseValueText(r.dose), 'dose aria');
    eq(r.timeAria, M.timeValueText(r.t), 'time aria');
    counts.readouts++;
  }
});

test('rose: petal length, pKi rings, slot layout and label opacity match v3 geometry', () => {
  const { R0, RMAX } = cap.rose;
  for (const { p, v } of cap.rose.petalV) eq(M.petalV(p), v, `petalV ${p}`);
  for (const { p, r } of cap.rose.ringR) near(R0 + M.ringR(p) * (RMAX - R0), r, 1e-9, `ring radius ${p}`);
  for (const { id, e, r } of cap.rose.roseR) {
    near(R0 + M.petalFraction(D, id, e) * (RMAX - R0), r, 1e-9, `petal radius ${id} e=${e}`);
    counts.rose++;
  }
  const slots = M.roseSlots(D);
  eq(slots.map(s => s.id), cap.layout.map(s => s.id), 'slot order');
  slots.forEach((s, i) => {
    near(s.center, cap.layout[i].center, 1e-12, `center ${s.id}`);
    near(s.half, cap.layout[i].half, 1e-12, `half ${s.id}`);
  });
  for (const { id, op } of cap.labelOp) near(M.labelOpacity(slots.find(s => s.id === id)), op, 1e-12, `label opacity ${id}`);
  eq(cap.rosekey, 'Petal length is binding strength' + M.roseKeyItems(D).map(i => i.verb).join(''), 'rose key text');
  eq(M.roseKeyItems(D).map(i => i.key), ['an', 'pa', 'ri'], 'actions in role order');
});

/* the three time-formatter changes from v3 (round 4, one rule for the readout, aria text, compare header and sentences; spec 1):
   23.9 h reads "1 day" (v3 "24 hours", a rounding mismatch with the readout's "1 day in");
   47 h reads "2 days" (v3 "1 day", while the readout already read "2 days in");
   167 h reads "1 week" (v3 "7 days", while the readout read "1 week in"; never "7 days"). */
const TIME_V4 = { 23.9: '1 day', 47: '2 days', 167: '1 week' };

test('time: axis, slider mapping, formatters, curve and tick text match v3', () => {
  for (const { h, v } of cap.time.xOf) near(M.xOf(h) * 1000, v, 1e-9, `xOf ${h}`);
  for (const { v, h } of cap.time.hOf) near(M.hOf(v / 1000), h, 1e-9, `hOf ${v}`);
  for (const { h, v } of cap.time.vOf) eq(M.sliderOf(h), v, `slider for ${h} h`);
  for (const { h, s } of cap.time.fmtSpan) eq(M.fmtSpan(h), s, `fmtSpan ${h}`);
  for (const { h, s } of cap.time.fmtTime) eq(M.fmtTime(h), TIME_V4[h] ?? s, `fmtTime ${h}`);
  for (const { h, c } of cap.conc.raw) near(M.concentration(D, h), c, 1e-12, `conc ${h}`);
  near(M.curveMax(D), cap.conc.CM, 1e-12, 'curve max');
  const pts = M.curvePoints(D);
  eq(pts.length, cap.conc.pts.length, 'curve point count');
  cap.conc.pts.forEach(([h, c], i) => {
    near(pts[i].h, h, 1e-12, `curve h ${i}`);
    near(pts[i].c, c, 1e-12, `curve c ${i}`);
  });
  eq(M.timeTicks().map(x => x[1]), cap.ticks.time, 'time tick text');
  eq(M.doseTicks().map(x => x[1]), cap.ticks.dose, 'dose tick text');
  eq(M.pkMarkers(D).map(m => m.text), cap.ticks.pk, 'pk marker text');
  eq(M.sliderOf(2 * 168), cap.time.vOf.find(x => x.h === 336).v, 'default time slider value');
  counts.time = 1;
});

test('snapshot: every symptom sentence and state in the snapshot matches v3', () => {
  for (const st of cap.states) {
    const snap = M.snapshot(D, { dose: st.dose, t: st.t, pin: st.pin });
    for (const row of snap.symptoms) {
      const want = st.model[row.id];
      eq(row.phase, want.phase, `snapshot phase ${row.id}`);
      eq(row.sentence, want.sym, `snapshot sentence ${row.id}`);
      eq(cssOf(row.colourKey), want.colour, `snapshot colour ${row.id}`);
      counts.snapshot++;
    }
  }
});

test('standalone use: a drug can be passed by name, and the pure functions do not touch the DOM', () => {
  eq(M.engagementAt('quetiapine', 'h1', 25), M.engagementAt(D, 'h1', 25), 'name lookup');
  eq(M.describeSym('quetiapine', 'sleepon', { dose: 300, t: 336, pin: null }), cap.states.find(s => s.dose === 300 && s.t === 336 && s.pin === null).model.sleepon.sym, 'sentence by name');
  eq(M.ease3(0), 0, 'ease3(0)');
  eq(M.ease3(1), 1, 'ease3(1)');
  eq(M.plain('<b>X</b>: y'), 'X: y', 'plain');
  eq(typeof globalThis.document, 'undefined', 'no DOM in node');
});

test('time: the readout, aria text, compare header and fmtTime agree at all 1000 slider positions', () => {
  for (let v = 0; v <= 1000; v++) {
    const h = M.hoursOfSlider(v);
    const ro = M.timeReadout(h);
    const words = M.fmtTime(h);
    const m = /^(\d+) (hour|day|week)s?$/.exec(words);
    assert.ok(m, `fmtTime shape "${words}" at slider ${v}`);
    eq(ro.value, +m[1], `readout number at slider ${v}`);
    eq(ro.unit, m[2], `readout unit at slider ${v}`);
    eq(ro.label, `${ro.unit}${ro.value === 1 ? '' : 's'} in`, `readout label at slider ${v}`);
    eq(M.timeValueText(h), `${words} after starting`, `slider aria text at slider ${v}`);
    eq(M.compareUnit(h), `mg a day, ${words} in`, `compare header at slider ${v}`);
    if (ro.unit === 'week') eq(ro.value, Math.max(1, Math.floor(h / 168)), `weeks are floored at slider ${v}`);
    counts.time++;
  }
});

test('target: NET names norquetiapine and the pKi its petal is drawn at', () => {
  eq(M.describeTarget(D, 'net'), 'NET: quetiapine blocks its reuptake, mostly through norquetiapine, pKi 7.6; quetiapine itself 5.0.', 'NET sentence');
  eq(M.petalFraction(D, 'net', 1), M.petalV(7.6), 'NET petal is drawn at the pKi the sentence names');
  eq(M.describeTarget(D, 'd2'), 'D2: quetiapine blocks it. Binding pKi 6.3.', 'a target without an ext keeps the v3 form');
  eq(M.describeTarget(D, 'sert'), 'SERT: no clinical role at this dose', 'a target with no role says so');
});

test('summary of checks', () => {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  console.log(`parity checks by group: ${JSON.stringify(counts)}`);
  assert.ok(total > 0);
});
