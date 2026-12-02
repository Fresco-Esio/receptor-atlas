/* The Cabinet, second draft. Reads window.CATALOGUE and builds:
     the title plate and twelve halls of drawer rows   (no hash, or #h/<class>)
     a specimen                                         (#m/<medication>, #m/<a>/with/<b>)
     a target                                           (#t/<target>)                          */
(() => {
  const C = window.CATALOGUE, T = C.targets;
  const RX = Object.fromEntries(C.receptors.map(r => [r.id, r]));
  const $ = id => document.getElementById(id);
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const WALL = { ssri: 'celestial', adatyp: 'cobalt', tca: 'umber', sga: 'oxblood', fga: 'vault', stim: 'cobalt', anx: 'verdigris', opioid: 'umber', psy: 'celestial', adren: 'cobalt', da: 'oxblood', antichol: 'verdigris' };
  const TWALL = { sert: 'celestial', serotonin_5ht1a: 'celestial', serotonin_5ht2a: 'celestial', serotonin_5ht2c: 'celestial', dat: 'oxblood', dopamine_d2: 'oxblood', dopamine_d3: 'oxblood', net: 'cobalt', alpha_1: 'cobalt', alpha_2: 'cobalt', beta_1: 'cobalt', gaba_a: 'verdigris', histamine_h1: 'umber', muscarinic_m1: 'umber', muscarinic_m3: 'umber', mu_opioid: 'umber' };
  const TRANSPORTERS = new Set(['sert', 'net', 'dat']);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen'];
  WORDS.push('seventeen', 'eighteen', 'nineteen');
  const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const word = n => WORDS[n] || (n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? '-' + WORDS[n % 10] : '') : String(n));
  const low = n => /^[A-Z]{2}/.test(n) ? n : n[0].toLowerCase() + n.slice(1);
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const list = xs => xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1];
  const fmt = p => p.toFixed(1);
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  let count = 0;
  const G = C.groups.map((g, i) => ({ ...g, i, roman: ROMAN[i] }));
  const GROUP = Object.fromEntries(G.map(g => [g.id, g]));
  const AG = G.flatMap(g => C.agents.filter(a => a.g === g.id).map(a => ({ ...a, no: ++count, slug: slug(a.name) })));
  const BY = Object.fromEntries(AG.map(a => [a.slug, a]));
  const no3 = a => String(a.no).padStart(3, '0');
  const measured = a => T.map((t, i) => ({ t, i, b: a.b[t.id] })).filter(x => x.b && x.b.n > 0).sort((x, y) => y.b.pki - x.b.pki);

  /* ---------- words ---------- */
  const termFor = b => ({ thread: 'uncurated', pam: 'pam', partial: 'partial', inverse: 'inverse', rise: 'agonist', hang: b.act === 'ri' ? 'reuptake' : 'antagonist' }[FIG.form(b)]);
  const actWord = b => !b.act ? 'action unrecorded' : b.actFull === 'Inhibition' ? 'reuptake inhibitor' : b.actFull.toLowerCase();
  const verb = b => !b.act ? '' : FIG.form(b) === 'pam' ? 'boosts' : FIG.form(b) === 'partial' ? 'partly activates' : FIG.form(b) === 'inverse' ? 'quiets' : { ag: 'activates', an: 'blocks', ri: 'stops reuptake at', pa: 'partly activates' }[b.act];
  const GLOSS = {
    affinity: ['Affinity', 'How tightly a drug holds its target, written as pKᵢ: each step up is ten times tighter. A pKᵢ of 9 binds at nanomolar concentrations; 6 needs a thousand times more drug.', 'Affinity says nothing about what the drug does once bound.'],
    antagonist: ['Antagonist', 'Occupies the receptor and produces no response of its own, so its effect is whatever the natural signal would have done.', 'Naloxone and prazosin are neutral antagonists.'],
    inverse: ['Inverse agonist', 'Some receptors signal a little even when empty. An inverse agonist pushes that resting activity below baseline, so it does more than block.', 'Pimavanserin at 5-HT2A; propranolol at β receptors.'],
    agonist: ['Agonist', 'Binds and switches the receptor on. A full agonist can drive the maximal response the tissue allows.', 'Morphine and fentanyl at μ; clonidine at α2.'],
    partial: ['Partial agonist', 'Switches the receptor on, but only part of the way, even when every receptor is occupied. Where tone is low it adds signal; where tone is high it competes the full agonist off and lowers it.', 'Aripiprazole at D2; buprenorphine at μ.'],
    pam: ['Positive allosteric modulator', 'Binds away from the natural signal’s site and makes the receptor respond more strongly when the signal arrives. It cannot open the channel alone.', 'Benzodiazepines at GABA-A.'],
    reuptake: ['Reuptake inhibitor', 'Blocks the transporter that clears a neurotransmitter from the synapse, so the transmitter lingers and keeps acting on its receptors.', 'SSRIs at SERT; methylphenidate at DAT and NET.'],
    uncurated: ['Action unrecorded', 'The binding has been measured, but no curated source in this collection says what the drug does once bound. It is drawn as a thread so it is never mistaken for a known action.', ''],
  };
  const term = (key, text) => `<button type="button" class="term" data-term="${key}" aria-expanded="false">${text}</button>`;

  function gist(a) {
    const m = measured(a);
    if (!m.length) return 'No measured binding at any of these sixteen targets.';
    const top = m.filter(x => x.b.pki >= 7).slice(0, 3);
    if (!top.length) return `Nothing here holds tighter than pKᵢ 7; its strongest hold is ${m[0].t.label} at ${fmt(m[0].b.pki)}.`;
    const names = top.map(x => x.t.label);
    let s = top.length === 1 ? `Holds ${names[0]} most tightly` : `Holds ${names[0]} most tightly, then ${list(names.slice(1))}`;
    const known = top.filter(x => x.b.act), unknown = top.filter(x => !x.b.act), verbs = known.map(x => verb(x.b));
    if (known.length === top.length && verbs.every(v => v === verbs[0])) return `${s}. It ${verbs[0]} ${top.length === 1 ? 'it' : top.length === 2 ? 'both' : 'all three'}.`;
    const by = {};
    known.forEach(x => (by[verb(x.b)] ||= []).push(x.t.label));
    const parts = Object.entries(by).map(([v, ts]) => `${v} ${list(ts)}`);
    if (parts.length) s += `. It ${list(parts)}`;
    if (unknown.length) s += `${parts.length ? '; what it does at ' : '. What it does at '}${list(unknown.map(x => x.t.label))} is not recorded`;
    return s + '.';
  }
  function rowSub(a) {
    const m = measured(a); if (!m.length) return 'no measured binding';
    const s = m.filter(x => x.b.pki >= 7).slice(0, 3);
    return s.length ? s.map(x => x.t.label).join(', ') : `${m[0].t.label}, weakly`;
  }
  function hallDesc(g) {
    const as = AG.filter(a => a.g === g.id), tally = {}; let silent = 0;
    as.forEach(a => { const k = FIG.tightest(a, T); if (k < 0) silent++; else tally[T[k].label] = (tally[T[k].label] || 0) + 1; });
    const top = Object.entries(tally).sort((x, y) => y[1] - x[1]);
    const [first, second] = top;
    let s = `${cap(word(as.length))} medications. `;
    if (first[1] === as.length) s += `Every one of them holds ${first[0]} more tightly than anything else measured here.`;
    else if (first[1] === 1) s += 'No two of them agree on what they hold most tightly.';
    else s += `${cap(word(first[1]))} hold ${first[0]} most tightly${second && second[1] > 1 ? `, ${word(second[1])} ${second[0]}` : ''}${top.length > 2 || (second && second[1] === 1) ? `, and the rest scatter` : ''}.`;
    if (silent) s += ` ${cap(word(silent))} ${silent === 1 ? 'has' : 'have'} no measured binding at these sixteen targets.`;
    return s;
  }

  /* ---------- the title plate ---------- */
  const FORMS = [['scale', 'affinity', 'the longer, the tighter'], ['rise', 'agonist', 'activates'], ['partial', 'partial', 'activates, to a ceiling'], ['pam', 'pam', 'boosts the natural signal'], ['hang', 'antagonist', 'blocks, or stops reuptake'], ['inverse', 'inverse', 'pushes below rest'], ['thread', 'uncurated', 'binds, effect unrecorded'], ['none', '', 'tested, nothing bound']];
  $('key').innerHTML = FORMS.map(([k, t, l]) => `<li>${FIG.formMark(k)}${t ? term(t, cap(l)) : cap(l)}</li>`).join('');
  const contentsHTML = () => G.map(g => `<a href="#h/${g.id}"><span>${g.roman}</span><span>${esc(g.label)}</span><span>${AG.filter(a => a.g === g.id).length}</span></a>`).join('');

  function search(q) {
    q = q.trim().toLowerCase(); if (!q) return null;
    const rank = n => { n = n.toLowerCase(); return n.startsWith(q) ? 0 : n.split(/[\s-]+/).some(w => w.startsWith(q)) ? 1 : q.length > 2 && n.includes(q) ? 2 : 9; };
    const drugs = AG.map(a => [rank(a.name), a]).filter(x => x[0] < 9).sort((x, y) => x[0] - y[0] || x[1].no - y[1].no).map(x => x[1]);
    const targets = T.filter(t => Math.min(rank(t.label), q.length > 3 ? rank(t.def) : 9, rank(t.label.replace('-', ''))) < 9);
    const groups = G.filter(g => rank(g.label) < 9);
    return { drugs, targets, groups };
  }
  function renderContents(q = '') {
    const r = search(q);
    if (!r) { $('contents').innerHTML = contentsHTML(); return; }
    const exact = r.targets.filter(t => t.label.toLowerCase().replace('-', '').startsWith(q.trim().toLowerCase().replace('-', '')));
    const rows = [
      ...exact.map(t => `<a href="#t/${t.id}"><span>◇</span><span>${t.label}</span><span>target</span></a>`),
      ...r.drugs.map(a => `<a href="#m/${a.slug}"><span class="n">${no3(a)}</span><span>${esc(a.name)}</span><span></span></a>`),
      ...r.groups.map(g => `<a href="#h/${g.id}"><span>${g.roman}</span><span>${esc(g.label)}</span><span>${AG.filter(a => a.g === g.id).length}</span></a>`),
      ...r.targets.filter(t => !exact.includes(t)).map(t => `<a href="#t/${t.id}"><span>◇</span><span>${t.label}</span><span>target</span></a>`),
    ].slice(0, 12);
    $('contents').innerHTML = rows.join('') || `<p>Nothing in the Cabinet matches “${esc(q)}”.</p>`;
    $('contents').querySelector('a')?.classList.add('first');
  }
  renderContents();
  document.fonts.ready.then(() => { $('contents').style.minHeight = $('contents').offsetHeight + 'px'; });

  /* ---------- halls ---------- */
  $('halls').innerHTML = G.map(g => `
    <section class="hall" id="hall-${g.id}" data-room="${WALL[g.id]}" data-g="${g.i}" aria-labelledby="hn-${g.id}">
      <header class="hall-head">
        <span class="hall-num" aria-hidden="true">${g.roman}</span>
        <h2 id="hn-${g.id}">${esc(g.label)}</h2>
        <p class="hall-desc">${hallDesc(g)}</p>
      </header>
      <div class="hall-rule"></div>
      <div class="drawers">
        <div class="scale"></div>
        ${AG.filter(a => a.g === g.id).map(a => `<a class="drawer" href="#m/${a.slug}" data-slug="${a.slug}">
          <span class="drawer-no">No. ${no3(a)}</span>
          <span class="drawer-name"><b>${esc(a.name)}</b><small>${esc(rowSub(a))}</small></span>
          <span class="drawer-fig"></span><i class="hairline"></i></a>`).join('')}
      </div>
    </section>`).join('');

  let figW = 0;
  function layoutRows() {
    const w = document.querySelector('.drawers').clientWidth;
    const next = Math.floor(Math.min(1060, w - 5.6 * 16 - Math.max(262, w * 0.23)));
    if (!w || next === figW) return; figW = next;
    const { u, xs } = FIG.columns(figW), font = Math.min(12.5, u / 4.1);
    const sc = `<svg class="memb" width="${figW}" height="26" viewBox="0 0 ${figW} 26" role="group" aria-label="Targets">
      <path class="rail-line" d="M${xs.map((x, i) => `${(x - u / 2).toFixed(1)} .5 H${(x + u / 2).toFixed(1)} M${(x - u / 2).toFixed(1)} 25.5 H${(x + u / 2).toFixed(1)}`).join(' M')}"/>
      ${T.map((t, i) => `<a href="#t/${t.id}" data-i="${i}" aria-label="${t.label}: every medication that holds it"><rect x="${(xs[i] - u / 2).toFixed(1)}" y="-6" width="${u.toFixed(1)}" height="38" fill="transparent"/><text x="${xs[i].toFixed(1)}" y="17" text-anchor="middle" style="font-size:${font.toFixed(1)}px">${t.label}</text></a>`).join('')}</svg>`;
    document.querySelectorAll('.drawers').forEach(d => d.style.setProperty('--fig', figW + 'px'));
    document.querySelectorAll('.scale').forEach(s => { s.innerHTML = sc; });
    document.querySelectorAll('.drawer').forEach(d => { d.querySelector('.drawer-fig').innerHTML = FIG.row(BY[d.dataset.slug], T, figW, 84); });
  }

  /* pointing along a row reads it out under the name, and lights the target above */
  let lastRow = null;
  function clearRow() {
    if (!lastRow) return;
    lastRow.querySelector('small').textContent = rowSub(BY[lastRow.dataset.slug]);
    lastRow.querySelector('.hairline').classList.remove('on');
    lastRow.parentElement.querySelectorAll('.scale a.on').forEach(a => a.classList.remove('on'));
    lastRow = null;
  }
  $('halls').addEventListener('mousemove', e => {
    const row = e.target.closest('.drawer');
    if (row !== lastRow) clearRow();
    if (!row) return;
    const svg = row.querySelector('.memb'), x = e.clientX - svg.getBoundingClientRect().left;
    const { u, xs } = FIG.columns(figW), i = xs.findIndex(c => Math.abs(c - x) <= u / 2 + .5);
    lastRow = row;
    const heads = row.parentElement.querySelectorAll('.scale a'), line = row.querySelector('.hairline'), small = row.querySelector('small');
    heads.forEach((h, k) => h.classList.toggle('on', k === i));
    if (x < 0 || i < 0) { small.textContent = rowSub(BY[row.dataset.slug]); line.classList.remove('on'); return; }
    const t = T[i], b = BY[row.dataset.slug].b[t.id];
    small.innerHTML = !b ? `<em>${t.label}</em> never tested` : b.n === 0 ? `<em>${t.label}</em> nothing bound` : `<em>${t.label}</em> ${fmt(b.pki)}, ${esc(actWord(b))}`;
    line.style.left = (svg.getBoundingClientRect().left - row.getBoundingClientRect().left + xs[i]) + 'px';
    line.classList.add('on');
  });
  $('halls').addEventListener('mouseleave', clearRow);

  /* ---------- a specimen ---------- */
  const tlink = x => `<a href="#t/${x.t.id}">${x.t.label}${x.b && x.b.n ? ` <span>${fmt(x.b.pki)}</span>` : ''}</a>`;
  function stateFor(t, b) {
    const rx = RX[t.id]; if (!rx || !b.act) return null;
    return b.act === 'an' ? rx.understimulated : rx.overstimulated;
  }
  function holdHTML({ t, b, i }, k) {
    const s = stateFor(t, b), rx = RX[t.id], f = FIG.form(b);
    const short = f === 'partial';
    return `<section class="hold reveal">
      <figure class="hold-fig">${FIG.receptor(t.id, f, i)}</figure>
      <div>
        <h2><a href="#t/${t.id}">${esc(rx ? rx.name.replace(/ \(.*\)$/, '') : t.label)}</a></h2>
        <p class="does">${cap(actWord(b)).match(/^[AEIOU]/) ? 'An' : 'A'} ${term(termFor(b), esc(actWord(b)))} here, holding at pKᵢ ${fmt(b.pki)} across ${b.n === 1 ? 'one measurement' : word(b.n) + ' measurements'}.</p>
        ${s ? `<p class="state">${short ? `Toward ${esc(s.title)}, stopping short of it` : esc(s.title)}</p><ul>${s.presentation.slice(0, 3).map(p => `<li>${esc(p)}</li>`).join('')}</ul>`
            : `<p class="state">${esc(t.def)}.</p>`}
        <p class="more"><a href="#t/${t.id}">Everything that holds ${t.label}</a>${rx ? `<a href="../../../../public/receptor-function.html#${t.id}">Its entry in the Archive</a>` : ''}</p>
      </div>
    </section>`;
  }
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
  function compareLede(a, z) {
    const r = T.map(t => ({ t, x: a.b[t.id], y: z.b[t.id] })).filter(q => q.x?.act && q.y?.act && q.x.n > 0 && q.y.n > 0 && Math.min(q.x.pki, q.y.pki) >= 6.5)
      .sort((p, q) => q.x.pki + q.y.pki - p.x.pki - p.y.pki);
    const differ = r.filter(q => verb(q.x) !== verb(q.y)), same = r.filter(q => verb(q.x) === verb(q.y));
    if (differ.length) return `At ${differ[0].t.label}, ${low(a.name)} ${verb(differ[0].x)} where ${low(z.name)} ${verb(differ[0].y)}.`;
    if (same.length) { const d = same[0].x.pki - same[0].y.pki; return `They act alike at ${list(same.slice(0, 3).map(q => q.t.label))}${Math.abs(d) >= .5 ? `, though ${d > 0 ? low(a.name) : low(z.name)} holds ${same[0].t.label} more tightly` : ''}.`; }
    return 'No recorded action in common at the targets they hold most tightly.';
  }
  function specimenHTML(a, z) {
    const g = GROUP[a.g], m = measured(a), k = AG.indexOf(a), prev = AG[k - 1], next = AG[k + 1];
    const strong = m.filter(x => x.b.pki >= 6.5), reads = strong.filter(x => x.b.act).slice(0, 4);
    const unrec = strong.filter(x => !x.b.act), weak = m.filter(x => x.b.pki < 6.5);
    const none = T.filter(t => a.b[t.id] && a.b[t.id].n === 0), never = T.filter(t => !a.b[t.id]);
    const name = esc(a.name);
    return `
      <div class="topline"><a href="#h/${g.id}">← ${g.roman} · ${esc(g.label)}</a><span>${z ? '' : '<kbd>←</kbd> <kbd>→</kbd> walk · '}<kbd>Esc</kbd> return</span></div>
      <article>
        <header class="spec-head">
          ${z ? `<h1 class="pair">${name} <span>${esc(z.name)}</span></h1>` : `<div><h1>${name}</h1><p class="no">No. ${no3(a)}</p></div>`}
          <p class="lede">${esc(z ? compareLede(a, z) : gist(a))}</p>
        </header>
        <figure class="membrane reveal"><div id="plate"></div>
          <figcaption><span>${z ? `<b>${name}</b> in full line, <b class="b">${esc(z.name)}</b> dotted. Rises where it activates, hangs where it blocks.` : 'Rises where it activates, hangs where it blocks; a thread where the effect is unrecorded. Numbers are pKᵢ.'}</span>
          ${z ? `<span><a class="beside" href="#m/${z.slug}">Turn to ${esc(z.name)}</a> &nbsp; <a class="beside" href="#m/${a.slug}">Put it away</a></span>` : `<button type="button" class="beside" id="beside">Set it beside another</button>`}</figcaption>
        </figure>
        ${z ? compareSay(a, z) : reads.map(holdHTML).join('')}
        <dl class="provenance">
          <dt>Class</dt><dd><a href="#h/${g.id}">${esc(g.label)}</a></dd>
          ${unrec.length ? `<dt>Also holds, effect unrecorded</dt><dd>${unrec.map(tlink).join(', ')}</dd>` : ''}
          ${weak.length ? `<dt>Holds weakly</dt><dd>${weak.map(tlink).join(', ')}</dd>` : ''}
          ${none.length ? `<dt>Tested, nothing bound</dt><dd>${none.map(t => tlink({ t })).join(', ')}</dd>` : ''}
          ${never.length ? `<dt>Never tested</dt><dd>${never.map(t => tlink({ t })).join(', ')}</dd>` : ''}
          <dt>Source</dt><dd>${m.length ? `${m.reduce((s, x) => s + x.b.n, 0)} human measurements, PDSP KiDB; actions IUPHAR/BPS` : 'No human binding in PDSP KiDB for these targets'}</dd>
        </dl>
        <nav class="walk" aria-label="Neighbouring medications">
          ${prev ? `<a href="#m/${prev.slug}">← No. ${no3(prev)}<b>${esc(prev.name)}</b></a>` : '<span></span>'}
          ${next ? `<a href="#m/${next.slug}">No. ${no3(next)} →<b>${esc(next.name)}</b></a>` : '<span></span>'}
        </nav>
      </article>`;
  }

  /* ---------- a target ---------- */
  function targetHTML(t) {
    const rx = RX[t.id], ti = T.indexOf(t), trans = TRANSPORTERS.has(t.id);
    const all = AG.filter(a => a.b[t.id]?.n > 0).map(a => ({ ...a, b: a.b[t.id] })).sort((x, y) => y.b.pki - x.b.pki);
    const none = AG.filter(a => a.b[t.id] && a.b[t.id].n === 0);
    if (all[0]) all[0].top = true;
    const kinds = [['Activate it', 'activate', ['rise']], ['Boost it', 'boost', ['pam']], ['Partly activate it', 'partly activate', ['partial']], [trans ? 'Stop it' : 'Block it', trans ? 'stop' : 'block', ['hang']], ['Push it below rest', 'below rest', ['inverse']], ['Effect unrecorded', 'unrecorded', ['thread']]];
    const groups = kinds.map(([title, short, ks]) => ({ title, short, items: all.filter(x => ks.includes(FIG.form(x.b))) })).filter(x => x.items.length);
    const known = groups.filter(x => x.short !== 'unrecorded'), un = groups.find(x => x.short === 'unrecorded');
    const li = x => `<li><a href="#m/${x.slug}">${esc(x.name)}<span>${fmt(x.b.pki)}</span></a></li>`;
    const st = (kind, title, s) => s ? `<div class="reveal">${FIG.receptor(t.id, kind, ti)}<h2>${title}</h2><p class="st">${esc(s.title)}</p><ul>${s.presentation.slice(0, 3).map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>` : '';
    const states = !rx ? '' : trans ? st('rest', 'At rest', rx.normal_state) + st('hang', 'Stopped', rx.overstimulated)
      : st('hang', 'Blocked', rx.understimulated) + st('rest', 'At rest', rx.normal_state) + st(t.id === 'gaba_a' ? 'pam' : 'rise', 'Activated', rx.overstimulated);
    const def = t.def.replace(/:.*$/, '').replace(/ \((?:[A-Z0-9, &a-z]+)\)/, m => m);
    const after = /:/.test(t.def) ? cap(t.def.split(':').slice(1).join(':').trim()) + '.' : '';
    return { groups, html: `
      <div class="topline"><a href="${lead ? `#m/${lead.a.slug}${lead.z ? '/with/' + lead.z.slug : ''}` : '#'}">← ${lead ? esc(lead.a.name) : 'The Cabinet'}</a><span><kbd>←</kbd> <kbd>→</kbd> walk the targets · <kbd>Esc</kbd> return</span></div>
      <article>
        <header class="target-head reveal">
          <div>
            <h1>${t.label}</h1>
            <p class="lede">${esc(def)}. ${cap(word(all.length))} of ninety-two medications hold it${all[0] ? `, ${esc(low(all[0].name))} most tightly` : ''}.</p>
            <p class="more">${esc(after)} ${rx ? `<a href="../../../../public/receptor-function.html#${t.id}">Its entry in the Archive</a>` : ''}</p>
          </div>
          ${FIG.receptor(t.id, 'rest', ti)}
        </header>
        <figure class="chandelier reveal" id="chandelier"></figure>
        <div class="roll" style="--cols:${Math.max(2, Math.min(4, known.length + (un ? 1 : 0)))}">
          ${known.map(g => `<section><h2>${g.title}</h2><ul>${g.items.map(li).join('')}</ul></section>`).join('')}
          ${un ? `<section class="${un.items.length > 16 || known.length > 3 ? 'wide' : ''}"><h2>${un.title}</h2><ul>${un.items.map(li).join('')}</ul></section>` : ''}
        </div>
        ${none.length ? `<p class="unbound">Tested here, nothing bound: ${none.map(a => `<a href="#m/${a.slug}">${esc(a.name)}</a>`).join(', ')}.</p>` : ''}
        ${states ? `<section class="states" style="--n:${trans ? 2 : 3}" aria-label="What each state looks like">${states}</section>` : ''}
        <nav class="walk" aria-label="Neighbouring targets">
          ${T[ti - 1] ? `<a href="#t/${T[ti - 1].id}">← Before it<b>${T[ti - 1].label}</b></a>` : '<span></span>'}
          ${T[ti + 1] ? `<a href="#t/${T[ti + 1].id}">After it →<b>${T[ti + 1].label}</b></a>` : '<span></span>'}
        </nav>
      </article>` };
  }

  /* ---------- routes ---------- */
  const home = $('home'), view = $('view');
  let route = { kind: 'home' }, homeY = 0, lead = null; // lead: where a target was opened from
  function parse() {
    const p = decodeURIComponent(location.hash.slice(1)).split('/');
    if (p[0] === 'm' && BY[p[1]]) return { kind: 'm', a: BY[p[1]], z: p[2] === 'with' && BY[p[3]] && BY[p[3]] !== BY[p[1]] ? BY[p[3]] : null };
    if (p[0] === 't') { const t = T.find(x => x.id === p[1]); if (t) return { kind: 't', t }; }
    return { kind: 'home', hall: p[0] === 'h' && GROUP[p[1]] ? p[1] : null };
  }
  function drawFigures() {
    const W = Math.floor(view.clientWidth - parseFloat(getComputedStyle(view).paddingLeft) * 2);
    if (route.kind === 'm') {
      const amp = Math.round(Math.max(105, Math.min(190, (innerHeight - 500) / 2)));
      $('plate').innerHTML = FIG.plate(route.a, T, W, { amp, twin: route.z, label: `${route.a.name}, its hold on sixteen targets` });
    }
    if (route.kind === 't') $('chandelier').innerHTML = FIG.chandelier(route.groups, W);
  }
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { threshold: .12 });

  function show(next) {
    const was = route; route = next;
    if (was.kind !== 't') lead = was.kind === 'm' ? was : null;
    document.body.dataset.view = next.kind;
    if (next.kind === 'home') {
      view.hidden = true; view.innerHTML = ''; home.hidden = false;
      layoutRows();
      const back = was.kind === 'm' && next.hall === was.a.g ? document.querySelector(`.drawer[data-slug="${was.a.slug}"]`) : null;
      if (back) { back.scrollIntoView({ block: 'center', behavior: 'instant' }); back.focus({ preventScroll: true }); }
      else if (next.hall) $('hall-' + next.hall).scrollIntoView({ behavior: was.kind === 'home' && !still ? 'smooth' : 'instant' });
      else if (was.kind !== 'home') scrollTo({ top: homeY, behavior: 'instant' });
      onScroll();
    } else {
      home.hidden = true; view.hidden = false;
      if (next.kind === 'm') view.innerHTML = specimenHTML(next.a, next.z);
      else { const r = targetHTML(next.t); next.groups = r.groups; view.innerHTML = r.html; }
      drawFigures();
      const keep = was.kind === 'm' && next.kind === 'm' && was.a === next.a;
      if (!keep) scrollTo({ top: 0, behavior: 'instant' });
      document.body.dataset.room = next.kind === 'm' ? WALL[next.a.g] : TWALL[next.t.id];
      requestAnimationFrame(() => requestAnimationFrame(() => view.querySelectorAll('.reveal').forEach(el => seen.observe(el))));
      if (keep) view.querySelector('.membrane').classList.add('in');
      document.title = `${next.kind === 'm' ? next.a.name : next.t.label} · The Cabinet`;
      rail();
    }
    if (next.kind === 'home') document.title = 'The Cabinet · catalogue study, second draft';
    renderIndex();
  }
  function go() {
    const next = parse();
    closeNote(); closeIndex();
    const src = next.kind === 'm' && route.kind === 'home' ? document.querySelector(`.drawer[data-slug="${next.a.slug}"] .memb`) : null;
    if (route.kind === 'home' && next.kind !== 'home') homeY = scrollY;
    if (!document.startViewTransition || still || document.hidden || (route.kind === 'home' && next.kind === 'home')) return show(next);
    if (src) src.style.viewTransitionName = 'specimen';
    const vt = document.startViewTransition(() => {
      if (src) src.style.viewTransitionName = '';
      show(next);
      const dst = src && $('plate')?.firstElementChild;
      if (dst) dst.style.viewTransitionName = 'specimen';
    });
    vt.ready.catch(() => {});
    vt.finished.finally(() => { const d = $('plate')?.firstElementChild; if (d) d.style.viewTransitionName = ''; }).catch(() => {});
  }
  addEventListener('hashchange', go);
  const escapeTo = () => { location.hash = route.kind === 'm' ? (route.z ? `m/${route.a.slug}` : `h/${route.a.g}`) : lead ? `m/${lead.a.slug}${lead.z ? '/with/' + lead.z.slug : ''}` : ''; };

  /* ---------- the rail and the walls ---------- */
  $('rail').insertAdjacentHTML('beforeend', G.map((g, i) => `<i style="top:${(i / (G.length - 1)) * 100}%"></i>`).join(''));
  const halls = [...document.querySelectorAll('.hall')], dots = [...document.querySelectorAll('.rail i')];
  let here = -1;
  function rail() {
    const cur = route.kind === 'm' ? GROUP[route.a.g].i : route.kind === 't' ? -1 : here;
    dots.forEach((d, i) => { d.classList.toggle('lit', i < cur); d.classList.toggle('here', i === cur); });
    $('railFill').style.transform = `scaleY(${Math.max(0, cur) / (G.length - 1)})`;
  }
  function onScroll() {
    if (route.kind !== 'home') return;
    const line = innerHeight * .55; let cur = -1;
    halls.forEach((h, i) => { if (h.getBoundingClientRect().top < line) cur = i; });
    const foot = document.querySelector('.colophon').getBoundingClientRect().top < line;
    here = cur;
    document.body.dataset.room = foot ? 'vault' : cur < 0 ? 'atrium' : halls[cur].dataset.room;
    rail();
  }
  addEventListener('scroll', () => { closeNote(); onScroll(); }, { passive: true });
  halls.forEach(h => { h.querySelectorAll('.drawer').forEach(d => seen.observe(d)); });
  const ruleSeen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.closest('.hall').classList.add('ruled'); }), { threshold: 0 });
  halls.forEach(h => ruleSeen.observe(h.querySelector('.hall-desc')));

  /* ---------- the index ---------- */
  const index = $('index'), ixFind = $('indexFind');
  let choosing = null, openGroup = null;
  function renderIndex() {
    const q = ixFind.value, r = search(q);
    const cur = openGroup ?? (route.kind === 'm' ? route.a.g : here >= 0 ? G[here].id : null);
    const href = a => choosing ? `#m/${choosing.slug}/with/${a.slug}` : `#m/${a.slug}`;
    const items = as => as.map(a => `<a href="${href(a)}"${route.kind === 'm' && route.a === a ? ' class="at"' : ''}>${esc(a.name)}</a>`).join('');
    let html = G.map(g => {
      const as = (r ? r.drugs : AG).filter(a => a.g === g.id && a !== choosing);
      if (r && !as.length) return '';
      const n = AG.filter(a => a.g === g.id).length;
      return `<div class="ix${r || cur === g.id ? ' open' : ''}"><button type="button" class="ix-head" data-g="${g.id}" aria-expanded="${!!(r || cur === g.id)}"><span>${esc(g.label)}</span><span>${r ? as.length : n}</span></button><div class="ix-items">${items(as)}</div></div>`;
    }).join('');
    const ts = choosing ? [] : r ? r.targets : T;
    if (ts.length) html += `<div class="ix${r || cur === 'targets' || route.kind === 't' ? ' open' : ''}"><button type="button" class="ix-head" data-g="targets" aria-expanded="${!!(r || cur === 'targets')}"><span>Targets</span><span>${ts.length}</span></button><div class="ix-items">${ts.map(t => `<a href="#t/${t.id}"${route.kind === 't' && route.t === t ? ' class="at"' : ''}>${t.label}</a>`).join('')}</div></div>`;
    $('indexList').innerHTML = html || `<p class="index-empty">Nothing matches “${esc(q)}”.</p>`;
    $('indexAsk').hidden = !choosing;
    if (choosing) $('indexAsk').textContent = `Set ${choosing.name} beside`;
  }
  function openIndex(focus) {
    if (!index.classList.contains('open')) { renderIndex(); index.classList.add('open'); index.inert = false; $('indexTab').setAttribute('aria-expanded', 'true'); $('indexTab').textContent = 'Close'; $('indexList').querySelector('.ix.open')?.scrollIntoView({ block: 'nearest' }); }
    if (focus) { ixFind.focus(); ixFind.select(); }
  }
  function closeIndex() {
    if (!index.classList.contains('open')) return;
    index.classList.remove('open'); index.inert = true; choosing = null; openGroup = null; ixFind.value = '';
    $('indexTab').setAttribute('aria-expanded', 'false'); $('indexTab').textContent = 'Index';
  }
  $('indexTab').addEventListener('click', () => index.classList.contains('open') ? closeIndex() : openIndex(true));
  $('railEdge').addEventListener('mouseenter', () => openIndex(false));
  index.addEventListener('mouseleave', () => { if (!choosing && !index.contains(document.activeElement)) closeIndex(); });
  ixFind.addEventListener('input', renderIndex);
  ixFind.addEventListener('keydown', e => { if (e.key === 'Enter') $('indexList').querySelector('.ix.open .ix-items a')?.click(); });
  $('indexList').addEventListener('click', e => {
    const h = e.target.closest('.ix-head'); if (!h) return;
    const g = h.dataset.g;
    if (g !== 'targets' && !choosing && h.parentElement.classList.contains('open') && !ixFind.value) { closeIndex(); location.hash = 'h/' + g; return; }
    openGroup = g; renderIndex();
    $('indexList').querySelector(`[data-g="${g}"]`)?.focus();
  });

  /* ---------- margin notes ---------- */
  const note = $('note'); let noteFor = null;
  function openNote(btn) {
    if (noteFor === btn) return closeNote();
    closeNote();
    const g = GLOSS[btn.dataset.term]; if (!g) return;
    note.innerHTML = `<h2>${g[0]}</h2><p>${g[1]}</p>${g[2] ? `<p>${g[2]}</p>` : ''}`;
    note.hidden = false;
    const r = btn.getBoundingClientRect(), w = note.offsetWidth, h = note.offsetHeight;
    note.style.left = Math.max(12, Math.min(r.left, innerWidth - w - 16)) + 'px';
    note.style.top = (r.bottom + h + 16 > innerHeight ? r.top - h - 10 : r.bottom + 10) + 'px';
    btn.setAttribute('aria-expanded', 'true'); noteFor = btn;
  }
  function closeNote() { note.hidden = true; noteFor?.setAttribute('aria-expanded', 'false'); noteFor = null; }

  /* ---------- clicks and keys ---------- */
  document.addEventListener('click', e => {
    const tm = e.target.closest('.term'); if (tm) return openNote(tm);
    if (!e.target.closest('.note')) closeNote();
    if (e.target.closest('#beside')) { choosing = route.a; openIndex(true); renderIndex(); return; }
    const a = e.target.closest('a[href^="#"]');
    if (a && a.getAttribute('href') === location.hash) { e.preventDefault(); go(); }
    if (index.classList.contains('open') && !e.target.closest('.index, .tab, .rail-edge')) closeIndex();
  });
  view.addEventListener('mouseover', e => {
    const c = e.target.closest('.ch'); const out = view.querySelector('.readout'); if (!out) return;
    if (!c) { out.textContent = ''; return; }
    const W = +out.ownerSVGElement.getAttribute('width'), x = +c.dataset.x;
    out.textContent = `${c.dataset.name} ${c.dataset.pki}`;
    const half = out.getComputedTextLength() / 2;
    out.setAttribute('x', Math.max(half, Math.min(W - half, x))); out.setAttribute('y', c.dataset.y);
  });
  const find = $('find');
  find.addEventListener('input', () => renderContents(find.value));
  find.addEventListener('keydown', e => { if (e.key === 'Enter') { const a = $('contents').querySelector('a'); if (a && find.value.trim()) { a.click(); find.value = ''; renderContents(); } } });

  document.addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName);
    if (e.key === '/' && !typing) { e.preventDefault(); if (route.kind === 'home' && scrollY < innerHeight * .4) { find.focus(); find.select(); } else openIndex(true); return; }
    if (e.key === 'Escape') {
      if (noteFor) { const b = noteFor; closeNote(); b.focus(); return; }
      if (index.classList.contains('open')) { closeIndex(); $('indexTab').focus({ preventScroll: true }); $('indexTab').blur(); return; }
      if (document.activeElement === find) { find.value = ''; renderContents(); find.blur(); return; }
      if (route.kind !== 'home') escapeTo();
      return;
    }
    if (typing || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const d = e.key === 'ArrowRight' ? 1 : -1;
      if (route.kind === 'm' && !route.z) { const n = AG[AG.indexOf(route.a) + d]; if (n) location.hash = 'm/' + n.slug; }
      if (route.kind === 't') { const n = T[T.indexOf(route.t) + d]; if (n) location.hash = 't/' + n.id; }
    }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && document.activeElement?.classList.contains('drawer')) {
      e.preventDefault();
      const all = [...document.querySelectorAll('.drawer')];
      const n = all[all.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1)];
      if (n) { n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest' }); }
    }
  });
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (route.kind === 'home') layoutRows(); else drawFigures(); }, 120); });

  layoutRows();
  show(parse());
})();
