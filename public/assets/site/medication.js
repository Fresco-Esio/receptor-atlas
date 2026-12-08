/* Builds a medication's page: medication.html?m=<slug>, or two side by side with
   &with=<slug>. From the top: name, the plate (FIG.plate) with its key, a section for each
   target it holds and acts on, a box of facts, previous and next.
   Side by side, the sections give way to three columns comparing the two.
   Short names used throughout: a, z = the medication and the one beside it; t = a target;
   b = a binding { pki, n (measurements), act, actFull }.                                    */
(() => {
  const { T, RX, $, GROUP, AG, BY, WALL, U, word, low, cap, esc, list, fmt, param, measured, termFor, actWord, verb, term, here, keys, page, width } = MED;

  // a target's name as a link to its page, with the pKi if it was measured
  const tlink = x => { const to = U.t(x.t), inner = `${x.t.label}${x.b && x.b.n ? ` <span>${fmt(x.b.pki)}</span>` : ''}`; return to ? `<a href="${to}">${inner}</a>` : `<span>${inner}</span>`; };
  // the clinical state a binding pushes toward: blocking -> deficit, anything else -> excess
  function stateFor(t, b) {
    const rx = RX[t.id]; if (!rx || !b.act) return null;
    return b.act === 'an' ? rx.understimulated : rx.overstimulated;
  }
  // one target the medication holds: the receptor drawn with it in place, and what follows
  function holdHTML({ t, b, i }) {
    const s = stateFor(t, b), rx = RX[t.id], f = FIG.form(b);
    const short = f === 'partial';
    return `<section class="hold reveal">
      <figure class="hold-fig">${FIG.receptor(t.id, f, i)}</figure>
      <div>
        <h2>${U.t(t) ? `<a href="${U.t(t)}">${esc(rx ? rx.name.replace(/ \(.*\)$/, '') : t.label)}</a>` : esc(rx ? rx.name.replace(/ \(.*\)$/, '') : t.label)}</h2>
        <p class="does">${cap(actWord(b)).match(/^[AEIOU]/) ? 'An' : 'A'} ${term(termFor(b), esc(actWord(b)))} here, holding at pKᵢ ${fmt(b.pki)} across ${b.n === 1 ? 'one measurement' : word(b.n) + ' measurements'}.</p>
        ${s ? `<p class="state">${short ? `Toward ${esc(s.title)}, stopping short of it` : esc(s.title)}</p><ul>${s.presentation.slice(0, 3).map(p => `<li>${esc(p)}</li>`).join('')}</ul>`
            : `<p class="state">${esc(t.def)}.</p>`}
      </div>
    </section>`;
  }
  // The plate's key: only the marks this plate draws, each with its few words.
  function keyHTML(a, z) {
    const bs = [a, z].filter(Boolean).flatMap(d => T.map(t => d.b[t.id]).filter(b => b && b.n > 0));
    const has = new Set(bs.map(FIG.form)), ri = bs.filter(b => FIG.form(b) === 'hang').map(b => b.act === 'ri');
    const hang = ri.every(Boolean) ? ['reuptake', 'stops reuptake'] : ri.some(Boolean) ? ['antagonist', 'blocks, or stops reuptake'] : ['antagonist', 'blocks'];
    const marks = [['scale', 'affinity', 'the longer, the tighter'], ['rise', 'agonist', 'activates'], ['partial', 'partial', 'activates, to a ceiling'], ['pam', 'pam', 'boosts the natural signal'], ['hang', ...hang], ['inverse', 'inverse', 'pushes below rest'], ['thread', 'uncurated', 'effect unrecorded']]
      .filter(([k]) => k === 'scale' || has.has(k));
    const li = (svg, label) => `<li>${svg}<span>${label}</span></li>`;
    return `<ul class="legend" aria-label="Key">
      ${z ? `<li class="pair-mark"><span class="marks">${FIG.formMark('rise', { small: true })}${FIG.formMark('rise', { small: true, twin: true })}</span><span><b>${esc(a.name)}</b> <b class="b">${esc(z.name)}</b></span></li>` : ''}
      ${marks.map(([k, t, l]) => li(FIG.formMark(k, { small: true }), term(t, cap(l)))).join('')}</ul>`;
  }
  // side by side: where the two agree, where they part, and what only one holds (pKi 6.5 or tighter)
  function compareSay(a, z) {
    const rows = T.map(t => ({ t, x: a.b[t.id], y: z.b[t.id] }));
    const both = rows.filter(r => r.x?.n > 0 && r.y?.n > 0 && r.x.pki >= 6.5 && r.y.pki >= 6.5);
    const only = (p, q) => rows.filter(r => r[p]?.n > 0 && r[p].pki >= 6.5 && !(r[q]?.n > 0 && r[q].pki >= 6.5)).sort((m, n) => n[p].pki - m[p].pki);
    const same = both.filter(r => r.x.act && r.y.act && verb(r.x) === verb(r.y)), differ = both.filter(r => r.x.act && r.y.act && verb(r.x) !== verb(r.y)), dim = both.filter(r => !r.x.act || !r.y.act);
    const wide = both.filter(r => Math.abs(r.x.pki - r.y.pki) >= 1).sort((m, n) => Math.abs(n.x.pki - n.y.pki) - Math.abs(m.x.pki - m.y.pki)).slice(0, 3);
    const times = d => Math.round(10 ** d) >= 100 ? 'over a hundred' : Math.round(10 ** d);
    const pv = (r, p) => `${r.t.label} <span class="mono">${fmt(r[p].pki)}</span>`;
    return `<section class="compare-say" aria-label="Side by side">
      <div><h2>Where they agree</h2>
        <p>${same.length ? `Both ${list(Object.entries(same.reduce((m, r) => ((m[verb(r.x).replace(/s\b/, '')] ||= []).push(r.t.label), m), {})).map(([v, ts]) => `${v} ${list(ts)}`))}.` : both.length ? 'They share targets, but no recorded action in common.' : 'They share no target held at 6.5 or tighter.'}</p>
        ${dim.length ? `<p>Both also hold ${list(dim.map(r => r.t.label))}, with an action unrecorded for at least one.</p>` : ''}</div>
      <div><h2>Where they part</h2>
        ${differ.length ? `<p>They act differently at ${list(differ.map(r => r.t.label))}.</p>` : ''}
        ${wide.map(r => { const d = r.x.pki - r.y.pki; return `<p>${d > 0 ? a.name : z.name} holds ${r.t.label} ${times(Math.abs(d))} times tighter.</p>`; }).join('')}
        ${!differ.length && !wide.length ? '<p>Nothing they share differs by a full step of affinity or in recorded action.</p>' : ''}</div>
      <div><h2>What only one holds</h2>
        <p>${a.name}: ${only('x', 'y').slice(0, 6).map(r => pv(r, 'x')).join(', ') || 'nothing the other lacks'}.</p>
        <p>${z.name}: ${only('y', 'x').slice(0, 6).map(r => pv(r, 'y')).join(', ') || 'nothing the other lacks'}.</p></div>
    </section>`;
  }
  // The sentence beside the name. Only a medication with no strong hold needs one;
  // otherwise the plate says it and this returns ''.
  function ledeHTML(a) {
    const m = measured(a);
    if (!m.length) return '<p class="lede">No measured binding at any of these sixteen targets.</p>';
    const strong = m.filter(x => x.b.pki >= 7);
    if (!strong.length) return `<p class="lede">Nothing held tighter than pKᵢ 7; its strongest hold is ${m[0].t.label} at ${fmt(m[0].b.pki)}.</p>`;
    return '';
  }
  // the sentence beside two names: the sharpest difference, or else what they share
  function compareLede(a, z) {
    const r = T.map(t => ({ t, x: a.b[t.id], y: z.b[t.id] })).filter(q => q.x?.act && q.y?.act && q.x.n > 0 && q.y.n > 0 && Math.min(q.x.pki, q.y.pki) >= 6.5)
      .sort((p, q) => q.x.pki + q.y.pki - p.x.pki - p.y.pki);
    const differ = r.filter(q => verb(q.x) !== verb(q.y)), same = r.filter(q => verb(q.x) === verb(q.y));
    if (differ.length) return `At ${differ[0].t.label}, ${low(a.name)} ${verb(differ[0].x)} where ${low(z.name)} ${verb(differ[0].y)}.`;
    if (same.length) { const d = same[0].x.pki - same[0].y.pki; return `They act alike at ${list(same.slice(0, 3).map(q => q.t.label))}${Math.abs(d) >= .5 ? `, though ${d > 0 ? low(a.name) : low(z.name)} holds ${same[0].t.label} more tightly` : ''}.`; }
    return 'No recorded action in common at the targets they hold most tightly.';
  }
  // the whole page
  function pageHTML(a, z) {
    const g = GROUP[a.g], m = measured(a), k = AG.indexOf(a), prev = AG[k - 1], next = AG[k + 1];
    const strong = m.filter(x => x.b.pki >= 6.5), reads = strong.filter(x => x.b.act).slice(0, 4);
    const unrec = strong.filter(x => !x.b.act), weak = m.filter(x => x.b.pki < 6.5);
    const none = T.filter(t => a.b[t.id] && a.b[t.id].n === 0), never = T.filter(t => !a.b[t.id]);
    const name = esc(a.name);
    return `
      <nav class="topline" aria-label="Back"><a href="${U.home}">← Receptor Atlas</a>${z ? `<span><a href="${U.m(z)}">Turn to ${esc(z.name)}</a> · <a href="${U.m(a)}">Put it away</a></span>` : ''}</nav>
      <article>
        <header class="spec-head">
          ${z ? `<h1 class="pair">${name} <span>${esc(z.name)}</span></h1>` : `<div><h1>${name}</h1></div>`}
          ${z ? `<p class="lede">${esc(compareLede(a, z))}</p>` : ledeHTML(a)}
        </header>
        <figure class="membrane reveal"><div class="swipe"><div id="plate"></div></div>
          <figcaption>${keyHTML(a, z)}
          ${z ? '' : `<button type="button" class="beside" id="beside">Set it beside another</button>`}</figcaption>
        </figure>
        ${z ? compareSay(a, z) : reads.map(holdHTML).join('')}
        <dl class="provenance">
          <dt>Class</dt><dd>${esc(g.label)}</dd>
          ${unrec.length ? `<dt>Also holds, effect unrecorded</dt><dd>${unrec.map(tlink).join(', ')}</dd>` : ''}
          ${weak.length ? `<dt>Holds weakly</dt><dd>${weak.map(tlink).join(', ')}</dd>` : ''}
          ${none.length ? `<dt>Tested, nothing bound</dt><dd>${none.map(t => tlink({ t })).join(', ')}</dd>` : ''}
          ${never.length ? `<dt>Never tested</dt><dd>${never.map(t => tlink({ t })).join(', ')}</dd>` : ''}
          <dt>Source</dt><dd>${m.length ? `${m.reduce((s, x) => s + x.b.n, 0)} human measurements, PDSP KiDB; actions IUPHAR/BPS` : 'No human binding in PDSP KiDB for these targets'}</dd>
        </dl>
        <nav class="walk" aria-label="Neighbouring medications">
          ${prev ? `<a href="${U.m(prev)}"><span>← ${esc(prev.name)}</span></a>` : '<span></span>'}
          ${next ? `<a href="${U.m(next)}"><span>${esc(next.name)} →</span></a>` : '<span></span>'}
        </nav>
      </article>`;
  }

  let a, z;
  // read the address, write the page; false when it names no medication
  function draw() {
    a = BY[param('m')]; if (!a) return false;
    z = BY[param('with')]; if (!z || z === a) z = null;
    here.a = a;
    document.body.dataset.room = WALL[a.g];
    document.title = `${z ? `${a.name} and ${z.name}` : a.name} · Receptor Atlas`;
    $('view').innerHTML = pageHTML(a, z);
    return true;
  }
  // the plate is laid out in pixels, so it is drawn after the markup and again on resize;
  // on a phone it is drawn at its own box's width, wider than the page, and swipes sideways
  const PHONE = matchMedia('(max-width: 640px)');
  function figures() {
    const amp = Math.round(Math.max(105, Math.min(190, (innerHeight - 500) / 2)));
    $('plate').innerHTML = FIG.plate(a, T, PHONE.matches ? $('plate').clientWidth : width(), { amp, twin: z, label: `${a.name}, its hold on sixteen targets` });
  }
  page(draw, figures);

  // left and right arrows step through the medications; Esc puts the second away, or goes back
  keys.step = d => { if (!a || z) return; const n = AG[AG.indexOf(a) + d]; if (n) location.href = U.m(n); };
  keys.escape = () => { location.href = a && z ? U.m(a) : U.home; };
})();
