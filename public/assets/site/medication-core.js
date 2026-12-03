/* What a medication's page needs before it can draw: the roster and its lookups, small text
   helpers, the Index panel, margin notes, shared keys, and the overlay of live binding data.
     medication.html?m=<slug>    one medication   (&with=<slug> sets a second beside it)
   medication.js builds the page itself from what this file returns as window.MED.
   The front page and the receptors' pages are in receptor-function.html.
   The binding values come from /api/atlas/cabinet/binding: "cabinet" is the database's name
   for binding data (see scripts/seed-data.js), not a page.                                   */
window.MED = (() => {
  const C = window.CATALOGUE, T = C.targets;                   // the roster from data.js, and its sixteen targets
  const RX = Object.fromEntries(C.receptors.map(r => [r.id, r])); // target id -> its clinical text
  const $ = id => document.getElementById(id);
  // the wall colour for each medication class (body[data-room] in medication.css)
  const WALL = { ssri: 'celestial', adatyp: 'cobalt', tca: 'umber', sga: 'oxblood', fga: 'vault', stim: 'cobalt', anx: 'verdigris', opioid: 'umber', psy: 'celestial', adren: 'cobalt', da: 'oxblood', antichol: 'verdigris' };
  const HOME = 'receptor-function.html';

  /* ---------- small text helpers ---------- */
  const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen'];
  WORDS.push('seventeen', 'eighteen', 'nineteen');
  const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  // word(3) -> 'three';  low('Clozapine') -> 'clozapine' (acronyms kept);  list(['a','b','c']) -> 'a, b and c'
  const word = n => WORDS[n] || (n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? '-' + WORDS[n % 10] : '') : String(n));
  const low = n => /^[A-Z]{2}/.test(n) ? n : n[0].toLowerCase() + n.slice(1);
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const list = xs => xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1];
  const fmt = p => p.toFixed(1);
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  /* ---------- addresses ---------- */
  const U = {
    home: HOME,
    m: (a, z) => `medication.html?m=${a.slug}${z ? `&with=${z.slug}` : ''}`,
    t: t => FIG.receptorHref(t),
  };
  const param = k => new URLSearchParams(location.search).get(k) || '';

  /* ---------- the roster ---------- */
  // G: the classes in order.  AG: every medication, in class order.  BY: slug -> medication.
  const G = C.groups.map((g, i) => ({ ...g, i }));
  const GROUP = Object.fromEntries(G.map(g => [g.id, g]));
  let agents = C.agents;
  const AG = [], BY = {};
  function fill() {
    AG.length = 0; Object.keys(BY).forEach(k => delete BY[k]);
    G.forEach(g => agents.filter(a => a.g === g.id).forEach(a => { const x = { ...a, no: AG.length + 1, slug: slug(a.name) }; AG.push(x); BY[x.slug] = x; }));
  }
  fill();

  /* The database is the authority where it can be reached; the embedded roster stands in for
     it offline. Resolves true when the live values differ from what was first drawn.        */
  const round = b => ({ ...b, pki: b.pki ?? (b.ki > 0 ? Math.round((9 - Math.log10(b.ki)) * 100) / 100 : 0) });
  const print = as => JSON.stringify(as.map(a => [a.name, a.g, T.map(t => { const b = a.b[t.id]; return b ? [b.n || 0, b.n ? b.pki : 0, !!b.nc, b.act || '', b.actFull || ''] : 0; })]));
  const live = (async () => {
    try {
      const got = await (await fetch('/api/atlas/cabinet/binding')).json();
      if (!Array.isArray(got) || !got.length) return false;
      const byName = new Map(got.map(a => [a.name, { ...a, b: Object.fromEntries(Object.entries(a.b || {}).map(([k, b]) => [k, round(b)])) }]));
      const next = agents.map(a => { const l = byName.get(a.name); byName.delete(a.name); return l || a; });
      byName.forEach(a => next.push(a));
      const changed = print(next) !== print(agents);
      agents = next; if (changed) fill();
      return changed;
    } catch (e) { return false; } // offline: keep the embedded roster
  })();

  // a medication's measured bindings, tightest first
  const measured = a => T.map((t, i) => ({ t, i, b: a.b[t.id] })).filter(x => x.b && x.b.n > 0).sort((x, y) => y.b.pki - x.b.pki);

  /* ---------- words for an action ----------
     termFor: which margin note explains it.  actWord: the noun.  verb: what it does to the target. */
  const termFor = b => ({ thread: 'uncurated', pam: 'pam', partial: 'partial', inverse: 'inverse', rise: 'agonist', hang: b.act === 'ri' ? 'reuptake' : 'antagonist' }[FIG.form(b)]);
  const actWord = b => !b.act ? 'action unrecorded' : b.actFull === 'Inhibition' ? 'reuptake inhibitor' : b.actFull.toLowerCase();
  const verb = b => !b.act ? '' : FIG.form(b) === 'pam' ? 'boosts' : FIG.form(b) === 'partial' ? 'partly activates' : FIG.form(b) === 'inverse' ? 'quiets' : { ag: 'activates', an: 'blocks', ri: 'stops reuptake at', pa: 'partly activates' }[b.act];
  // margin notes: title, what it means, an example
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

  /* Matches for the Index's search box: names that start with the query, then a word inside
     the name, then anywhere. */
  function search(q) {
    q = q.trim().toLowerCase(); if (!q) return null;
    const rank = n => { n = n.toLowerCase(); return n.startsWith(q) ? 0 : n.split(/[\s-]+/).some(w => w.startsWith(q)) ? 1 : q.length > 2 && n.includes(q) ? 2 : 9; };
    const drugs = AG.map(a => [rank(a.name), a]).filter(x => x[0] < 9).sort((x, y) => x[0] - y[0] || x[1].no - y[1].no).map(x => x[1]);
    const targets = T.filter(t => Math.min(rank(t.label), q.length > 3 ? rank(t.def) : 9, rank(t.label.replace('-', ''))) < 9);
    const groups = G.filter(g => rank(g.label) < 9);
    return { drugs, targets, groups };
  }

  // a .reveal block draws itself the first time it scrolls into view
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { threshold: .12 });

  /* ---------- the Index: every medication by class, then the receptors ----------
     `choosing` is set while the visitor picks a second medication to set beside the first. */
  const here = { a: null }; // the medication on the page, set by medication.js
  const index = $('index'), ixFind = $('indexFind');
  let choosing = null, openGroup = null;
  function renderIndex() {
    const q = ixFind.value, r = search(q);
    const cur = openGroup ?? here.a?.g;
    const href = a => choosing ? U.m(choosing, a) : U.m(a);
    const items = as => as.map(a => `<a href="${href(a)}"${here.a?.slug === a.slug ? ' class="at" aria-current="page"' : ''}>${esc(a.name)}</a>`).join('');
    let html = G.map(g => {
      const as = (r ? r.drugs : AG).filter(a => a.g === g.id && a.slug !== choosing?.slug);
      if (r && !as.length) return '';
      const n = AG.filter(a => a.g === g.id).length;
      return `<div class="ix${r || cur === g.id ? ' open' : ''}"><button type="button" class="ix-head" data-g="${g.id}" aria-expanded="${!!(r || cur === g.id)}"><span>${esc(g.label)}</span><span>${r ? as.length : n}</span></button><div class="ix-items">${items(as)}</div></div>`;
    }).join('');
    const ts = choosing ? [] : (r ? r.targets : T).filter(t => U.t(t));
    if (ts.length) html += `<div class="ix${r || cur === 'targets' ? ' open' : ''}"><button type="button" class="ix-head" data-g="targets" aria-expanded="${!!(r || cur === 'targets')}"><span>Receptors</span><span>${ts.length}</span></button><div class="ix-items">${ts.map(t => `<a href="${U.t(t)}">${t.label}</a>`).join('')}</div></div>`;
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
  index.addEventListener('mouseleave', () => { if (!choosing && !index.contains(document.activeElement)) closeIndex(); });
  ixFind.addEventListener('input', renderIndex);
  ixFind.addEventListener('keydown', e => { if (e.key === 'Enter') $('indexList').querySelector('.ix.open .ix-items a')?.click(); });
  $('indexList').addEventListener('click', e => {
    const h = e.target.closest('.ix-head'); if (!h) return;
    const g = h.dataset.g;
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
    if (e.target.closest('#beside')) { choosing = here.a; openIndex(true); renderIndex(); return; }
    if (index.classList.contains('open') && !e.target.closest('.index, .tab')) closeIndex();
  });
  addEventListener('scroll', closeNote, { passive: true });
  addEventListener('pageshow', e => { if (e.persisted) { closeIndex(); closeNote(); } });

  const keys = {}; // medication.js adds escape() and step(direction)
  document.addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName);
    if (e.key === '/' && !typing) { e.preventDefault(); openIndex(true); return; }
    if (e.key === 'Escape') {
      if (noteFor) { const b = noteFor; closeNote(); b.focus(); return; }
      if (index.classList.contains('open')) { closeIndex(); $('indexTab').focus({ preventScroll: true }); $('indexTab').blur(); return; }
      return keys.escape?.();
    }
    if (typing || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') keys.step?.(e.key === 'ArrowRight' ? 1 : -1);
  });

  /* ---------- drawing the page ----------
     page(draw, figures): draw() writes the markup and returns false if the address names no
     medication; figures() draws what needs a measured width. Both run at once from the embedded
     roster, and again if the live data turns out to differ. */
  const view = $('view');
  function page(draw, figures) {
    const first = draw();
    if (first) { figures(); requestAnimationFrame(() => requestAnimationFrame(() => view.querySelectorAll('.reveal').forEach(el => seen.observe(el)))); }
    live.then(changed => {
      if (!changed && first) return;
      if (draw()) { figures(); view.querySelectorAll('.reveal').forEach(el => el.classList.add('in')); }
      else missing();
      renderIndex();
    });
    let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (view.querySelector('article')) figures(); }, 120); });
  }
  function missing() {
    document.title = 'Not found · Receptor Atlas';
    view.innerHTML = `<nav class="topline" aria-label="Back"><a href="${HOME}">← Receptor Atlas</a></nav><div class="absent"><h1>Not found</h1><p>No medication has that name. <a href="${HOME}">Go back to the list</a>.</p></div>`;
  }
  // the width a plate may fill
  const width = () => Math.floor(view.clientWidth - parseFloat(getComputedStyle(view).paddingLeft) * 2);

  // Medication pages morph into one another; leaving for a receptor or the front page is a plain cut.
  addEventListener('pageswap', e => {
    if (!e.viewTransition || /\/medication\.html$/.test(new URL(e.activation?.entry?.url || location.href).pathname)) return;
    e.viewTransition.ready.catch(() => {});
    e.viewTransition.skipTransition();
  });

  return { T, RX, $, GROUP, AG, BY, WALL, U, word, low, cap, esc, list, fmt, param, measured, termFor, actWord, verb, term, here, keys, page, width };
})();
