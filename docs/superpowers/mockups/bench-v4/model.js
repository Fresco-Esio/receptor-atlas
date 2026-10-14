/* bench-v4 model: the medication bench's behaviour as pure functions of BENCH data and a state.
 *
 * No DOM, no timers, no animation. The only input besides arguments is globalThis.BENCH (load
 * bench-v4/data/quetiapine.js first). Browser: window.BenchModel. Node: globalThis.BenchModel.
 *
 * A "state" is { dose, t, pin }: dose in mg a day, t in hours since starting, pin the dose being compared
 * with (null when not comparing). Every function reproduces the arithmetic of medication-bench-v3.html;
 * bench-v4/model.test.mjs checks that against values captured from v3 itself.
 *
 * Colours are not in here. Functions that name an action return its key ('an', 'pa', 'ri', 'ag').
 * Fractions are 0..1 unless a name says otherwise. Hours are hours.
 */
(function (G) {
  'use strict';

  const K = {
    doseMin: 25, doseMax: 800, doseStep: 25, doseDefault: 300,
    timeMinH: 1, timeMaxH: 8 * 168, timeDefaultH: 2 * 168,
    sliderSteps: 1000,               // the time slider runs 0..1000 along the log axis
    pKiMin: 5, pKiMax: 9.8, petalFloor: 0.075,
    paintFloor: 0.004,               // a petal is drawn only above this engagement
    ka: 1.6,                         // one-compartment absorption rate per hour (v3 constant; not sourced)
    tweenMs: 420,                    // rose tween duration, cubic ease-out
    slotWeight: { measured: 1, screened: 0.3, silent: 0.12 },
    labelFade: { zeroDeg: 6, spanDeg: 8 },   // axis label opacity = clamp((slot degrees - 6) / 8)
    labelInteractiveMin: 0.2                 // an axis label takes focus and clicks only above this opacity
  };

  const bench = () => {
    if (!G.BENCH) throw new Error('BenchModel: load bench-v4/data/quetiapine.js (window.BENCH) first');
    return G.BENCH;
  };
  const drugOf = d => (typeof d === 'string' ? bench().drugs[d] : d);
  const labelOf = id => {
    const t = bench().targets.find(x => x.id === id);
    if (!t) throw new Error('BenchModel: unknown target ' + id);
    return t.label;
  };
  const actionVerb = key => bench().actions[key].verb;
  const symptomsOf = drug => [...drug.mind, ...drug.body];
  const symptomOf = (drug, s) => (typeof s === 'string' ? symptomsOf(drug).find(x => x.id === s) : s);
  const normalise = st => ({ dose: st && st.dose != null ? st.dose : K.doseDefault, t: st && st.t != null ? st.t : K.timeDefaultH, pin: st && st.pin != null ? st.pin : null });
  const DEFAULT_STATE = { dose: K.doseDefault, t: K.timeDefaultH, pin: null };

  /* ---------- engagement: which targets the dose reaches, and how far ---------- */

  function engagementAt(drug, targetId, dose) {
    const r = drugOf(drug).role[targetId];
    if (!r || dose < r.from) return 0;
    return 0.35 + 0.65 * Math.min(1, (dose - r.from) / (r.full - r.from));
  }
  const engagedAt = (drug, targetId, dose) => engagementAt(drug, targetId, dose) > 0;

  /* the action keys this drug uses, in the order its roles are written (the rose key's order) */
  function actionsUsed(drug) {
    return [...new Set(Object.values(drugOf(drug).role).map(r => r.act))];
  }
  /* the rose key: the length line is always there; one swatch per action used, with its verb */
  function roseKeyItems(drug) {
    return actionsUsed(drug).map(key => ({ key, verb: actionVerb(key).replace(/ at$/, '') }));
  }

  /* ---------- rose geometry (pKi scale and petal length) ---------- */

  const pRange = () => K.pKiMax - K.pKiMin;
  /* 0..1 petal length for a pKi: the floor below pKiMin, then linear to 1 at pKiMax */
  function petalV(p) {
    if (p == null) return 0;
    return p <= K.pKiMin ? K.petalFloor : K.petalFloor + (Math.min(K.pKiMax, p) - K.pKiMin) / pRange() * (1 - K.petalFloor);
  }
  /* 0..1 position of a pKi ring on the scale (clamped). The view maps it to radius: R0 + f * (RMAX - R0). */
  function ringR(p) {
    return Math.min(1, Math.max(0, (p - K.pKiMin) / pRange()));
  }
  /* a petal's reach as a fraction of the rose's radial span, at engagement e (0..1). The view maps it
     to pixels as R0 + fraction * (RMAX - R0). Zero for a target with no role. */
  function petalFraction(drug, targetId, e) {
    const d = drugOf(drug), role = d.role[targetId];
    if (!role) return 0;
    return petalV(role.ext || d.bind[targetId]) * e;
  }
  const isPetalDrawn = e => e > K.paintFloor;

  /* the rose's angular layout: a slot per target, weighted by how much the drug is known to do there */
  function roseSlots(drug) {
    const d = drugOf(drug), targets = bench().targets, W = K.slotWeight;
    const w = targets.map(t => {
      const p = d.bind[t.id];
      return d.role[t.id] || (p != null && p > K.pKiMin) ? W.measured : p == null ? W.silent : W.screened;
    });
    const tot = w.reduce((a, b) => a + b, 0);
    let acc = 0;
    return targets.map((t, i) => {
      const fr = w[i] / tot, center = -Math.PI / 2 + (acc + fr / 2) * 2 * Math.PI;
      acc += fr;
      return { id: t.id, label: t.label, center, half: fr * Math.PI };
    });
  }
  /* an axis label's opacity from its slot's width in degrees: narrow slots fade */
  function labelOpacity(slot) {
    const deg = slot.half * 2 * 180 / Math.PI;
    return Math.max(0, Math.min(1, (deg - K.labelFade.zeroDeg) / K.labelFade.spanDeg));
  }

  /* ---------- time: the 1 hour .. 8 week log axis ---------- */

  const LOG_MAX = Math.log10(K.timeMaxH);
  /* hours -> 0..1 along the log axis (0 at 1 hour, 1 at 8 weeks; anything under 1 hour clamps to 0) */
  const xOf = h => Math.log10(Math.max(h, 1)) / LOG_MAX;
  /* 0..1 along the axis -> hours */
  const hOf = f => Math.pow(10, f * LOG_MAX);
  /* the time slider's integer value (0..1000) for a time in hours */
  const sliderOf = h => Math.round(xOf(h) * K.sliderSteps);
  /* the time slider's integer value -> hours */
  const hoursOfSlider = v => hOf(v / K.sliderSteps);
  /* a dose's 0..1 position on the dose slider */
  const doseFraction = dose => (dose - K.doseMin) / (K.doseMax - K.doseMin);

  /* the ticks under each slider: [fraction, text] */
  const timeTicks = () => [[0, '1 hour'], [xOf(24), '1 day'], [xOf(168), '1 week'], [1, '8 weeks']];
  const doseTicks = () => [[0, '25'], [doseFraction(200), '200'], [doseFraction(400), '400'], [doseFraction(600), '600'], [1, '800']];

  function fmtSpan(h) {
    return h < 24 ? Math.round(h) + ' h' : h < 168 ? Math.round(h / 24) + ' d' : Math.round(h / 168) + ' wk';
  }
  /* the one time formatter. Every time the bench shows (the time readout, the compare header, the slider's aria text and
     the sentences) takes its number and unit from timeParts, so they cannot disagree (spec 1, one rule):
       under 24 h    whole hours, rounded (a time that rounds to 24 h reads as a day)
       24 h to 6.5 d days, rounded
       from a week   whole weeks, floored; a time under a week that rounds to 7 days reads "1 week", never "7 days" */
  function timeParts(h) {
    const hr = Math.round(h);
    if (hr < 24) return { value: Math.max(1, hr), unit: 'hour' };
    const dy = Math.round(h / 24);
    if (dy < 7) return { value: dy, unit: 'day' };
    return { value: Math.max(1, Math.floor(h / 168)), unit: 'week' };
  }
  const plural = (value, unit) => `${value} ${unit}${value === 1 ? '' : 's'}`;
  function fmtTime(h) {
    const p = timeParts(h);
    return plural(p.value, p.unit);
  }

  /* readouts carry their own units: "300 mg a day", "2 weeks in" */
  const doseReadout = dose => ({ value: dose, label: 'mg a day' });
  function timeReadout(t) {
    const p = timeParts(t);
    return { value: p.value, unit: p.unit, label: `${p.unit}${p.value === 1 ? '' : 's'} in` };
  }
  const doseValueText = dose => `${dose} mg a day`;
  const timeValueText = t => `${fmtTime(t)} after starting`;
  const compareUnit = t => `mg a day, ${fmtTime(t)} in`;
  const pinLabel = pin => (pin == null ? 'Compare with another dose' : `Clear ${pin} mg`);

  /* ---------- symptoms: phase, build, colour ---------- */

  /* 'off' (no target it needs is engaged at this dose), 'pending', 'arriving' (on[0] reached), 'present' (on[1] reached) */
  function phaseAt(drug, symptom, dose, tHours) {
    const d = drugOf(drug), s = symptomOf(d, symptom);
    if (!s.via.some(id => engagedAt(d, id, dose))) return 'off';
    if (tHours >= s.on[1]) return 'present';
    if (tHours >= s.on[0]) return 'arriving';
    return 'pending';
  }
  /* how far the effect has built, 0..1, on a log scale between on[0] and on[1] (takes a symptom object) */
  function built(symptom, tHours) {
    const s = symptom;
    if (tHours <= s.on[0]) return 0;
    if (tHours >= s.on[1]) return 1;
    return Math.log(tHours / s.on[0]) / Math.log(s.on[1] / s.on[0]);
  }
  /* the action key a symptom is coloured by: the first engaged target that produces it, else its first target */
  function colorKeyAt(drug, symptom, dose) {
    const d = drugOf(drug), s = symptomOf(d, symptom);
    const id = s.via.find(i => engagedAt(d, i, dose)) || s.via[0];
    return d.role[id].act;
  }
  /* the key row's state: 'gone' (not shown), 'only-pin' (shown only at the compared dose), or the phase */
  function symptomState(drug, symptom, state) {
    const d = drugOf(drug), s = symptomOf(d, symptom), st = normalise(state);
    const p = phaseAt(d, s, st.dose, st.t);
    const pp = st.pin != null ? phaseAt(d, s, st.pin, st.t) : 'off';
    if (p === 'off' && pp === 'off') return 'gone';
    if (p === 'off') return 'only-pin';
    return p;
  }
  /* the colour key of a row: the current dose while it is active, otherwise the compared dose */
  function symptomColourKey(drug, symptom, state) {
    const d = drugOf(drug), s = symptomOf(d, symptom), st = normalise(state);
    const p = phaseAt(d, s, st.dose, st.t);
    return colorKeyAt(d, s, p !== 'off' ? st.dose : (st.pin ?? st.dose));
  }
  /* the two marks on a row (now, and the compared dose's). absent: draw nothing. live: arriving or present.
     fill: 0..1 height of the mark's fill. */
  function markState(drug, symptom, state) {
    const d = drugOf(drug), s = symptomOf(d, symptom), st = normalise(state);
    const pick = ph => ({ absent: ph === 'off', live: ph === 'arriving' || ph === 'present', fill: ph === 'off' ? 0 : built(s, st.t) });
    const p = phaseAt(d, s, st.dose, st.t);
    const pp = st.pin != null ? phaseAt(d, s, st.pin, st.t) : 'off';
    return { now: pick(p), pin: pick(pp) };
  }

  /* ---------- anchors: a brain region or a body organ, lit by the symptoms it holds ---------- */

  /* lit: some symptom at this anchor is engaged at the current dose (time does not matter).
     colourKey: that symptom's action key (null when unlit). empty: no symptom here is shown. */
  function anchorState(drug, anchorId, state) {
    const d = drugOf(drug), st = normalise(state);
    const items = symptomsOf(d).filter(s => s.region === anchorId);
    const live = items.filter(s => phaseAt(d, s, st.dose, st.t) !== 'off');
    return {
      lit: live.length > 0,
      colourKey: live.length ? colorKeyAt(d, live[0], st.dose) : null,
      empty: !items.some(s => symptomState(d, s, st) !== 'gone')
    };
  }
  /* the nucleus that feeds a region, or null */
  function regionSource(drug, regionId) {
    const r = drugOf(drug).regions.find(x => x.id === regionId);
    return r && r.source ? { id: r.source, label: bench().sources[r.source].label } : null;
  }

  /* ---------- sentences (the same wording as v3; describeSym keeps v3's <b> around the label) ---------- */

  /* a target sentence is built from its parts, so the bold label in the detail line never comes from splitting text */
  const actionPhrase = key => bench().actions[key].phrase || `${bench().actions[key].verb} it`;
  function targetParts(drug, targetId) {
    const d = drugOf(drug), role = d.role[targetId];
    return {
      label: labelOf(targetId), drug: d.name.toLowerCase(), phrase: actionPhrase(role.act), via: role.via || '',
      pKi: d.bind[targetId].toFixed(1), ext: role.ext != null && role.via ? role.ext.toFixed(1) : null
    };
  }
  /* the part of the target sentence after the label: "quetiapine blocks it, mostly through norquetiapine. Binding pKi 8.1."
     Where the petal is drawn at a metabolite's pKi (role.ext), the sentence names the metabolite and that value, which is the
     value the petal uses, and gives the parent's own binding after it, so the sentence and the drawn length agree:
     "quetiapine blocks its reuptake, mostly through norquetiapine, pKi 7.6; quetiapine itself 5.0." */
  const targetRest = t => (t.ext != null
    ? `${t.drug} ${t.phrase}, mostly through ${t.via}, pKi ${t.ext}; ${t.drug} itself ${t.pKi}.`
    : `${t.drug} ${t.phrase}${t.via ? `, mostly through ${t.via}` : ''}. Binding pKi ${t.pKi}.`);
  function describeTarget(drug, targetId) {
    const d = drugOf(drug);
    if (!d.role[targetId]) return `${labelOf(targetId)}: no clinical role at this dose`;
    const t = targetParts(d, targetId);
    return `${t.label}: ${targetRest(t)}`;
  }
  function describeSym(drug, symptom, state) {
    const d = drugOf(drug), s = symptomOf(d, symptom), st = normalise(state);
    const dose = st.dose, t = st.t, pin = st.pin;
    const p = phaseAt(d, s, dose, t);
    const dd = p !== 'off' ? dose : pin;
    const how = s.via.filter(id => engagedAt(d, id, dd ?? dose)).map(id => `${actionVerb(d.role[id].act)} ${labelOf(id)}`).join(' and ');
    const pp = pin != null ? phaseAt(d, s, pin, t) : 'off';
    if (p === 'off' && pp === 'off') return `<b>${s.label}</b>: not at ${dose} mg a day. Needs ${s.via.map(labelOf).join(' or ')}.`;
    const why = `${s.adv ? 'can be caused' : 'relieved'} because ${d.name.toLowerCase()} ${how}. Usually ${fmtSpan(s.on[0])} to ${fmtSpan(s.on[1])} to show.`;
    if (pin != null && (p === 'off') !== (pp === 'off')) {
      return `<b>${s.label}</b>: at ${p === 'off' ? pin : dose} mg, not at ${p === 'off' ? dose : pin} mg, ${fmtTime(t)} after starting. ${why[0].toUpperCase() + why.slice(1)}`;
    }
    return `<b>${s.label}</b>: ${why}`;
  }
  /* the sentence with the markup removed (what the view uses for an accessible name) */
  const plain = html => html.replace(/<[^>]+>/g, '');

  /* ---------- tracing: the focus sets behind hover, keyboard focus and a held click ---------- */

  /* ref: { target: id } or { symptom: id }. Returns null when nothing is traced (a target the dose does not
     reach); otherwise the sets that stay lit (targets, symptoms, anchors) and the detail line (HTML).
     A target traces the symptoms it produces that are active now. A symptom traces every target it lists. */
  function traceFor(drug, ref, state) {
    const d = drugOf(drug), st = normalise(state), all = symptomsOf(d);
    if (ref && ref.target != null) {
      const id = ref.target;
      if (!engagedAt(d, id, st.dose)) return null;
      const its = all.filter(s => s.via.includes(id) && phaseAt(d, s, st.dose, st.t) !== 'off');
      const t = targetParts(d, id);
      return {
        targets: [id],
        symptoms: its.map(s => s.id),
        anchors: [...new Set(its.map(s => s.region))],
        detail: `<b>${t.label}</b>: ${targetRest(t)}`
      };
    }
    if (ref && ref.symptom != null) {
      const s = symptomOf(d, ref.symptom);
      return { targets: [...s.via], symptoms: [s.id], anchors: [s.region], detail: describeSym(d, s, st) };
    }
    return null;
  }

  /* ---------- concentration: the sparkline's one-compartment repeated-dose curve (per unit dose) ---------- */

  function concentration(drug, tHours) {
    const d = drugOf(drug), ke = Math.LN2 / d.pk.half;
    let c = 0;
    for (let k = 0; k * 24 <= tHours; k++) {
      const tt = tHours - k * 24;
      c += Math.exp(-ke * tt) - Math.exp(-K.ka * tt);
    }
    return c;
  }
  const curveCache = new WeakMap();
  /* n points from 1 hour to 8 weeks, evenly spaced on the log axis: { h, c, x } */
  function curvePoints(drug, n = 701) {
    const d = drugOf(drug);
    const cached = curveCache.get(d);
    if (cached && cached.n === n) return cached.pts;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const h = hOf(i / (n - 1));
      pts.push({ h, c: concentration(d, h), x: xOf(h) });
    }
    curveCache.set(d, { n, pts });
    return pts;
  }
  const curveMax = drug => Math.max(...curvePoints(drug).map(p => p.c));
  /* the sparkline up to time t: { x: 0..1 along the log axis, y: 0..1 height }. y is scaled by the dose
     against the 800 mg maximum, so the curve grows with the dose. */
  function sparkline(drug, dose, tHours) {
    const d = drugOf(drug), cm = curveMax(d), k = dose / K.doseMax;
    return curvePoints(d).filter(p => p.h <= tHours).map(p => ({ x: p.x, y: p.c / cm * k }));
  }
  /* the pharmacokinetic markers on the track: {id, hours, x, text} */
  function pkMarkers(drug) {
    const pk = drugOf(drug).pk;
    return [
      { id: 'tmax', hours: pk.tmax, x: xOf(pk.tmax), text: `peak ${pk.tmax} h` },
      { id: 'half', hours: pk.half, x: xOf(pk.half), text: `half-life ${pk.half} h` },
      { id: 'steady', hours: pk.steady, x: xOf(pk.steady), text: `steady state ${fmtSpan(pk.steady)}` }
    ];
  }

  /* ---------- the whole bench for one state, in one call ---------- */

  function snapshot(drug, state) {
    const d = drugOf(drug), st = normalise(state), pin = st.pin;
    const slots = roseSlots(d);
    const targets = bench().targets.map((t, i) => {
      const e = engagementAt(d, t.id, st.dose);
      const ghostE = pin != null ? engagementAt(d, t.id, pin) : 0;
      const slot = slots[i];
      const op = labelOpacity(slot);
      return {
        id: t.id, label: t.label,
        role: d.role[t.id] ? d.role[t.id].act : null,
        binding: d.bind[t.id] != null ? d.bind[t.id] : null,
        e, engaged: e > 0,
        petal: { fraction: petalFraction(d, t.id, e), drawn: isPetalDrawn(e) },
        ghost: pin != null ? { fraction: petalFraction(d, t.id, ghostE), drawn: ghostE > 0 } : null,
        slot: { center: slot.center, half: slot.half, opacity: op },
        labelInteractive: e > 0 && op > K.labelInteractiveMin
      };
    });
    const symptoms = symptomsOf(d).map(s => {
      const p = phaseAt(d, s, st.dose, st.t);
      const pp = pin != null ? phaseAt(d, s, pin, st.t) : 'off';
      return {
        id: s.id, label: s.label, region: s.region,
        polarity: s.adv ? 'cause' : 'relieve',
        via: s.via.slice(), on: s.on.slice(),
        phase: p, pinPhase: pp,
        state: symptomState(d, s, st),
        colourKey: symptomColourKey(d, s, st),
        built: built(s, st.t),
        mark: markState(d, s, st),
        sentence: describeSym(d, s, st)
      };
    });
    const anchors = [...d.regions, ...d.organs].map(r => ({
      id: r.id, label: r.label,
      kind: d.regions.includes(r) ? 'region' : 'organ',
      source: d.regions.includes(r) ? regionSource(d, r.id) : null,
      ...anchorState(d, r.id, st)
    }));
    return {
      dose: st.dose, t: st.t, pin, comparing: pin != null,
      doseReadout: doseReadout(st.dose), timeReadout: timeReadout(st.t),
      doseValueText: doseValueText(st.dose), timeValueText: timeValueText(st.t),
      compareUnit: compareUnit(st.t), pinLabel: pinLabel(pin),
      doseFraction: doseFraction(st.dose), pinFraction: pin != null ? doseFraction(pin) : null,
      timeSlider: sliderOf(st.t),
      rosekey: roseKeyItems(d),
      targets, symptoms, anchors,
      sparkline: sparkline(d, st.dose, st.t),
      markers: pkMarkers(d)
    };
  }

  const api = {
    K, DEFAULT_STATE,
    drugOf, labelOf, actionVerb, actionsUsed, roseKeyItems,
    engagementAt, engagedAt,
    petalV, ringR, petalFraction, isPetalDrawn, roseSlots, labelOpacity,
    xOf, hOf, sliderOf, hoursOfSlider, doseFraction, timeTicks, doseTicks,
    fmtSpan, timeParts, fmtTime, doseReadout, timeReadout, doseValueText, timeValueText, compareUnit, pinLabel,
    phaseAt, built, colorKeyAt, symptomState, symptomColourKey, markState, anchorState, regionSource,
    describeTarget, describeSym, plain, traceFor,
    concentration, curvePoints, curveMax, sparkline, pkMarkers,
    ease3: x => 1 - Math.pow(1 - x, 3),
    snapshot
  };

  G.BenchModel = api;
  if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
