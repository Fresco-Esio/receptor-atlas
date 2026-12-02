/* The Cabinet, catalogue-first study.
   Reads window.CATALOGUE (generated from the live Cabinet page) and builds one register:
   a row per medication, a spectrum of bindings across sixteen targets, rows that open in place,
   target heads that re-rank the register, and the Primer folded into margin notes. */
(() => {
  const C = window.CATALOGUE;
  const T = C.targets;
  const RX = Object.fromEntries(C.receptors.map(r => [r.id, r]));
  const GROUP = Object.fromEntries(C.groups.map(g => [g.id, g]));
  const PMIN = 5, PMAX = 9.8;
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const FAMILIES = [3, 2, 3, 3, 1, 2, 1, 1]; // transporters · dopamine · serotonin · adrenergic · H1 · muscarinic · GABA-A · μ
  const TRANSPORTERS = new Set(['sert', 'net', 'dat']);

  const ACT = {
    ag: { c: 'var(--action-agonist)', verb: 'activates', noun: 'agonist' },
    an: { c: 'var(--action-antagonist)', verb: 'blocks', noun: 'antagonist' },
    ri: { c: 'var(--action-reuptake-inhibitor)', verb: 'stops reuptake at', noun: 'reuptake inhibitor' },
    pa: { c: 'var(--action-partial)', verb: 'partly activates', noun: 'partial agonist' },
  };
  const termFor = b => {
    const f = (b.actFull || '').toLowerCase();
    if (f.includes('inverse')) return 'inverse';
    if (f.includes('allosteric')) return 'pam';
    if (f.includes('partial')) return 'partial';
    if (b.act === 'ag') return 'agonist';
    if (b.act === 'an') return 'antagonist';
    if (b.act === 'ri') return 'reuptake';
    return 'uncurated';
  };
  const actWord = b => b.act ? (b.actFull === 'Inhibition' ? 'reuptake inhibitor' : b.actFull.toLowerCase()) : 'action unrecorded';
  const verbFor = b => {
    if (!b.act) return 'binds, action unrecorded,';
    if ((b.actFull || '').includes('allosteric')) return 'boosts';
    return ACT[b.act].verb;
  };

  const GLOSS = {
    affinity: ['Affinity', 'How tightly a drug holds its target, written as pKᵢ: each step up is ten times tighter. A pKᵢ of 9 binds at nanomolar concentrations; 6 needs a thousand times more drug.', 'Affinity says nothing about what the drug does once bound. That is efficacy, and the two are independent.'],
    antagonist: ['Antagonist', 'Occupies the receptor and produces no response of its own, so its effect is whatever the natural signal would have done. How much that matters depends on how much tone there was to block.', 'Naloxone and prazosin are neutral antagonists.'],
    inverse: ['Inverse agonist', 'Some receptors signal a little even when empty. An inverse agonist pushes that resting activity below baseline, so it does more than block.', 'Pimavanserin at 5-HT2A; propranolol at β receptors.'],
    agonist: ['Agonist', 'Binds and switches the receptor on. A full agonist can drive the maximal response the tissue allows.', 'Morphine and fentanyl at μ; clonidine at α2.'],
    partial: ['Partial agonist', 'Switches the receptor on, but only part of the way, even when every receptor is occupied. Where tone is low it adds signal; where tone is high it competes the full agonist off and lowers it. A stabiliser with a ceiling.', 'Aripiprazole at D2; buprenorphine at μ.'],
    pam: ['Positive allosteric modulator', 'Binds away from the natural signal’s site and makes the receptor respond more strongly when the signal arrives. It cannot open the channel alone.', 'Benzodiazepines at GABA-A.'],
    reuptake: ['Reuptake inhibitor', 'Blocks the transporter that clears a neurotransmitter from the synapse, so the transmitter lingers and keeps acting on its receptors.', 'SSRIs at SERT; methylphenidate at DAT and NET.'],
    uncurated: ['Action unrecorded', 'The binding has been measured, but no curated source in this collection says what the drug does once bound. Drawn hollow so it is never mistaken for a known action.', ''],
  };

  /* ---------- layout: sixteen slots with gaps between target families ---------- */
  const slotCol = [];
  const colDefs = [];
  { let i = 0; FAMILIES.forEach((n, f) => { if (f) colDefs.push('var(--fgap)'); for (let k = 0; k < n; k++) { colDefs.push('var(--slot)'); slotCol[i++] = colDefs.length; } }); }
  const register = document.getElementById('register');
  register.style.setProperty('--slots', colDefs.join(' '));

  /* ---------- derived data ---------- */
  let n = 0;
  const AG = [];
  C.groups.forEach(g => C.agents.filter(a => a.g === g.id).forEach(a => AG.push({ ...a, no: ++n })));
  const measured = a => T.map(t => ({ t, b: a.b[t.id] })).filter(x => x.b && x.b.n > 0).sort((x, y) => y.b.pki - x.b.pki);
  const h01 = p => Math.max(0, Math.min(1, (p - PMIN) / (PMAX - PMIN)));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = p => p.toFixed(2).replace(/0$/, '');
  const list = xs => xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1];

  const state = { open: null, pinned: null, target: null, query: '' };

  /* ---------- spectrum ---------- */
  function slotHTML(a, t, i, opts = {}) {
    const b = a.b[t.id];
    const screened = b && (b.n > 0 || b.nc);
    let inner = '';
    if (b && b.n > 0) {
      const c = b.act ? ACT[b.act].c : 'var(--bone-dim)';
      inner = `<span class="ln${b.act ? '' : ' is-hollow'}" style="--h:${h01(b.pki).toFixed(3)};--c:${c}"></span>`;
      if (opts.values) inner += `<span class="val" style="--h:${h01(b.pki).toFixed(3)}">${fmt(b.pki)}</span>`;
    }
    if (opts.twin) {
      const tb = opts.twin.b[t.id];
      if (tb && tb.n > 0) {
        const c = tb.act ? ACT[tb.act].c : 'var(--bone-dim)';
        inner += `<span class="ln twin${tb.act ? '' : ' is-hollow'}" style="--h:${h01(tb.pki).toFixed(3)};--c:${c}"></span>`;
        inner += `<span class="val twin" style="--h:${h01(tb.pki).toFixed(3)}">${fmt(tb.pki)}</span>`;
      }
    }
    return `<span class="slot${screened ? ' is-screened' : ''}" data-t="${i}" style="grid-column:${slotCol[i]}">${inner}</span>`;
  }
  const spectrum = (a, opts) => `<span class="spec">${T.map((t, i) => slotHTML(a, t, i, opts)).join('')}</span>`;

  function summary(a) {
    if (state.target) {
      const b = a.b[state.target];
      if (!b) return 'not tested';
      if (b.n === 0) return 'tested, nothing bound';
      return `<b>pKᵢ ${fmt(b.pki)}</b> · ${esc(actWord(b))}`;
    }
    const m = measured(a);
    const strong = m.filter(x => x.b.pki >= 7).slice(0, 3);
    if (strong.length) return strong.map((x, k) => k ? esc(x.t.label) : `<b>${esc(x.t.label)}</b>`).join(' · ');
    return m.length ? `nothing past pKᵢ 7` : 'no measured binding';
  }

  function gist(a) {
    const m = measured(a);
    if (!m.length) return 'No measured binding at any of these sixteen targets.';
    const top = m.filter(x => x.b.pki >= 7).slice(0, 3);
    if (!top.length) return `Nothing here binds tighter than pKᵢ 7; its strongest hold is ${m[0].t.label} at ${fmt(m[0].b.pki)}.`;
    const names = top.map(x => x.t.label);
    let s = top.length === 1 ? `Binds most tightly at ${names[0]}` : `Binds most tightly at ${names[0]}, then ${list(names.slice(1))}`;
    const known = top.filter(x => x.b.act), unknown = top.filter(x => !x.b.act);
    const verbs = known.map(x => verbFor(x.b));
    if (known.length === top.length && verbs.every(v => v === verbs[0])) {
      s += `. It ${verbs[0]} ${top.length === 1 ? 'it' : top.length === 2 ? 'both' : 'all three'}.`;
    } else {
      const by = {};
      known.forEach(x => (by[verbFor(x.b)] ||= []).push(x.t.label));
      const parts = Object.entries(by).map(([v, ts]) => `${v} ${list(ts)}`);
      s += parts.length ? `. It ${list(parts)}` : '';
      if (unknown.length) s += `${parts.length ? '; what it does at ' : '. What it does at '}${list(unknown.map(x => x.t.label))} is not recorded`;
      s += '.';
    }
    return s;
  }

  /* ---------- the register ---------- */
  const rows = document.getElementById('rows');
  const band = document.getElementById('band');
  const bandFix = document.getElementById('band-fix');
  const ruler = document.getElementById('ruler');

  function renderRuler() {
    const tl = state.target && T.find(t => t.id === state.target);
    ruler.innerHTML = `
      <span class="c-name">${state.target ? 'Ranked by binding at ' + esc(tl.label) : 'Medication'}</span>
      <span class="c-spec spec">${T.map((t, i) =>
        `<button type="button" class="t-head${state.target === t.id ? ' is-on' : ''}" data-t="${i}" style="grid-column:${slotCol[i]}"
           aria-pressed="${state.target === t.id}" title="${esc(t.def)}"><span>${esc(t.label)}</span></button>`).join('')}</span>
      <span class="c-sum">${state.target ? 'At ' + esc(tl.label) : 'Binds most tightly'}</span>`;
  }

  const matches = a => !state.query || (a.name + ' ' + GROUP[a.g].label).toLowerCase().includes(state.query);

  function rowHTML(a, faint) {
    const open = state.open === a.name;
    return `<button type="button" class="row${open ? ' is-open' : ''}${state.pinned === a.name ? ' is-pinned' : ''}${faint ? ' is-faint' : ''}"
        data-a="${esc(a.name)}" aria-expanded="${open}">
      <span class="c-num">${a.no}</span>
      <span class="c-name">${esc(a.name)}</span>
      <span class="c-spec">${spectrum(a)}</span>
      <span class="c-sum">${summary(a)}</span>
    </button>${open ? drawerHTML(a) : ''}`;
  }

  function renderRows() {
    let html = '';
    if (state.target) {
      const tid = state.target;
      const rank = a => { const b = a.b[tid]; return !b ? -2 : b.n === 0 ? -1 : b.pki; };
      const list = AG.filter(matches).sort((x, y) => rank(y) - rank(x) || x.no - y.no);
      html = list.map(a => rowHTML(a, rank(a) < 0)).join('');
      if (!list.length) html = `<p class="empty">No medication matches “${esc(state.query)}”.</p>`;
    } else {
      C.groups.forEach((g, gi) => {
        const members = AG.filter(a => a.g === g.id && matches(a));
        if (!members.length) return;
        const total = AG.filter(a => a.g === g.id).length;
        html += `<div class="group"><span class="c-num">${ROMAN[gi]}</span><h2>${esc(g.label)}</h2>
          <span class="c-sum">${members.length === total ? total : members.length + ' of ' + total}</span></div>`;
        html += members.map(a => rowHTML(a)).join('');
      });
      if (!html) html = `<p class="empty">No medication matches “${esc(state.query)}”.</p>`;
    }
    rows.innerHTML = html;
    rows.prepend(band, bandFix);
    placeBand(bandFix, state.target ? T.findIndex(t => t.id === state.target) : -1);
  }

  /* ---------- the opened entry ---------- */
  function drawerHTML(a) {
    const twin = state.pinned && state.pinned !== a.name ? AG.find(x => x.name === state.pinned) : null;
    const strong = measured(a).filter(x => x.b.pki >= 6.5);
    const reads = strong.filter(x => x.b.act).slice(0, 4);
    const rest = strong.filter(x => !x.b.act);
    const pinned = state.pinned === a.name;
    return `<div class="drawer" role="region" aria-label="${esc(a.name)}">
      <div class="drawer-grid">
        <div class="d-id">
          <h3>${esc(a.name)}</h3>
          <p class="d-class">${esc(GROUP[a.g].label)} · entry ${a.no}</p>
          <p class="d-gist">${esc(gist(a))}</p>
          <div class="d-acts">
            <button type="button" data-do="pin" class="${pinned ? 'is-on' : ''}">${pinned ? '◆ Held for comparison' : 'Hold to compare'}</button>
            <button type="button" data-do="close">Close</button>
          </div>
        </div>
        <div class="plate${twin ? ' has-twin' : ''}">
          ${spectrum(a, { values: true, twin })}
          <p class="plate-cap">${twin
            ? `<b>${esc(a.name)}</b> above the rule, <b>${esc(twin.name)}</b> below it.`
            : `Lines stand from pKᵢ 5 at the rule to 9.8 at full height.`}
            Each value is the median of the human measurements PDSP holds.</p>
        </div>
        <div class="d-reads">${reads.map(readHTML).join('')}${rest.length ? `<div class="read-rest">
          <span>Also binds, action not recorded</span>
          <p>${rest.map(x => `<button type="button" data-rank="${x.t.id}" title="${esc(x.t.def)}"><b>${esc(x.t.label)}</b> ${fmt(x.b.pki)}</button>`).join(' &nbsp;·&nbsp; ')}</p>
        </div>` : ''}</div>
      </div>
    </div>`;
  }

  function readHTML({ t, b }) {
    const rx = RX[t.id];
    const term = termFor(b);
    const c = b.act ? ACT[b.act].c : 'var(--bone-dim)';
    const st = !rx || !b.act ? null : b.act === 'an' ? rx.understimulated : rx.overstimulated;
    const body = st
      ? `<p class="r-state" style="--c:${c}">${b.act === 'pa' ? 'Toward, with a ceiling: ' : ''}${esc(st.title)}</p>
         <ul>${st.presentation.slice(0, 2).map(p => `<li>${esc(p)}</li>`).join('')}</ul>`
      : `<p class="r-state" style="--c:${c}">${esc(b.act ? 'Toward ' + t.axis : 'Binds here; what it does is not recorded')}</p>
         <p class="r-plain">${esc(t.def)}.</p>`;
    return `<div class="read">
      <span class="r-val">${fmt(b.pki)}</span>
      <div class="r-target">
        <h4>${esc(t.label)}</h4>
        <p><button type="button" class="term" data-term="${term}">${esc(actWord(b))}</button>, ${b.n} measurement${b.n === 1 ? '' : 's'}</p>
      </div>
      <div class="r-body">${body}
        <p class="r-links">
          <button type="button" data-rank="${t.id}">Rank every medication at ${esc(t.label)}</button>
          ${rx ? `<a href="../../../../public/receptor-function.html#${t.id}">${esc(t.label)} in the Archive</a>` : ''}
        </p>
      </div>
    </div>`;
  }

  /* ---------- target mode ---------- */
  const note = document.getElementById('target-note');
  function renderTargetNote() {
    if (!state.target) { note.hidden = true; note.innerHTML = ''; return; }
    const t = T.find(x => x.id === state.target);
    const rx = RX[t.id];
    const meas = AG.filter(a => a.b[t.id] && a.b[t.id].n > 0).length;
    const none = AG.filter(a => a.b[t.id] && a.b[t.id].n === 0).length;
    const col = (label, c, s) => s ? `<div class="tn-state" style="--c:${c}"><h3>${label}</h3><p class="tn-title">${esc(s.title)}</p>
        <ul>${s.presentation.slice(0, 3).map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>` : '';
    let states;
    if (!rx) states = `<p class="tn-plain">${esc(t.def)}. Binding here pushes ${esc(t.axis)}. This target has no entry of its own in the Cabinet yet.</p>`;
    else if (TRANSPORTERS.has(t.id)) states = col('Reuptake stopped', ACT.ri.c, rx.overstimulated) + col('At rest', 'var(--bone-dim)', rx.normal_state);
    else states = col('Blocked', ACT.an.c, rx.understimulated) + col('At rest', 'var(--bone-dim)', rx.normal_state) + col('Activated', ACT.ag.c, rx.overstimulated);
    note.innerHTML = `
      <div class="tn-id">
        <h2 id="tn-name">${esc(rx ? rx.name : t.label)}</h2>
        <p>${esc(rx ? rx.mechanism_short : t.def)}. ${meas} of ${AG.length} medications have a measured binding here${none ? `, ${none} were tested and did not bind` : ''}.</p>
        <button type="button" class="tn-close" data-do="untarget">Back to the classes</button>
      </div>
      <div class="tn-states">${states}</div>`;
    note.hidden = false;
  }

  function setTarget(id) {
    state.target = state.target === id ? null : id;
    renderRuler(); renderTargetNote(); renderRows();
    register.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }

  /* ---------- bands and the line tooltip ---------- */
  function placeBand(el, i) {
    if (i < 0) { el.classList.remove('is-on'); return; }
    const head = ruler.querySelector(`.t-head[data-t="${i}"]`);
    if (!head) return;
    const r = head.getBoundingClientRect(), base = rows.getBoundingClientRect();
    el.style.left = (r.left - base.left) + 'px';
    el.style.width = r.width + 'px';
    el.classList.add('is-on');
  }

  const tip = document.getElementById('tip');
  let hoverT = -1;
  function setHover(i) {
    if (i === hoverT) return;
    ruler.querySelectorAll('.t-head.is-hover').forEach(h => h.classList.remove('is-hover'));
    hoverT = i;
    if (i >= 0) ruler.querySelector(`.t-head[data-t="${i}"]`)?.classList.add('is-hover');
    placeBand(band, i);
  }
  function showTip(e, a, t) {
    const b = a.b[t.id];
    let line, small = '';
    if (!b) line = 'never screened here';
    else if (b.n === 0) line = 'tested, nothing bound';
    else {
      line = `<i style="--c:${b.act ? ACT[b.act].c : 'var(--bone-dim)'}">${esc(actWord(b))}</i> · pKᵢ ${fmt(b.pki)}`;
      small = `${b.n} measurement${b.n === 1 ? '' : 's'}${b.n > 1 ? `, ${fmt(b.lo)} to ${fmt(b.hi)}` : ''}`;
    }
    tip.innerHTML = `<b>${esc(a.name)}</b> at ${esc(t.label)}<br>${line}${small ? `<small>${small}</small>` : ''}`;
    tip.hidden = false;
    const w = tip.offsetWidth;
    tip.style.left = Math.min(e.clientX + 14, innerWidth - w - 12) + 'px';
    tip.style.top = (e.clientY + 18) + 'px';
  }

  rows.addEventListener('mousemove', e => {
    const slot = e.target.closest('.slot');
    if (!slot) { setHover(-1); tip.hidden = true; return; }
    const i = +slot.dataset.t;
    setHover(i);
    const host = slot.closest('[data-a]') || slot.closest('.drawer')?.previousElementSibling;
    const a = host && AG.find(x => x.name === host.dataset.a);
    if (a) showTip(e, a, T[i]);
  });
  rows.addEventListener('mouseleave', () => { setHover(-1); tip.hidden = true; });
  ruler.addEventListener('mouseover', e => { const h = e.target.closest('.t-head'); setHover(h ? +h.dataset.t : -1); });
  ruler.addEventListener('mouseleave', () => setHover(-1));
  ruler.addEventListener('click', e => { const h = e.target.closest('.t-head'); if (h) setTarget(T[+h.dataset.t].id); });

  /* ---------- clicks inside the register ---------- */
  register.addEventListener('click', e => {
    const term = e.target.closest('.term'); if (term) return;
    const rank = e.target.closest('[data-rank]');
    if (rank) { setTarget(rank.dataset.rank); return; }
    const act = e.target.closest('[data-do]');
    if (act) {
      const d = act.dataset.do;
      if (d === 'untarget') setTarget(state.target);
      if (d === 'close') { const name = state.open; state.open = null; renderRows(); focusRow(name); }
      if (d === 'pin') { state.pinned = state.pinned === state.open ? null : state.open; renderRows(); }
      return;
    }
    const row = e.target.closest('.row');
    if (row) {
      const name = row.dataset.a;
      state.open = state.open === name ? null : name;
      renderRows();
      focusRow(name);
    }
  });
  const focusRow = name => rows.querySelector(`.row[data-a="${CSS.escape(name)}"]`)?.focus({ preventScroll: false });

  /* ---------- the Primer as margin notes ---------- */
  const noteEl = document.getElementById('note');
  let noteFor = null;
  function openNote(btn) {
    const g = GLOSS[btn.dataset.term]; if (!g) return;
    if (noteFor === btn) { closeNote(); return; }
    closeNote();
    noteEl.innerHTML = `<h5>${g[0]}</h5><p>${g[1]}</p>${g[2] ? `<p>${g[2]}</p>` : ''}`;
    noteEl.hidden = false;
    const r = btn.getBoundingClientRect();
    const w = noteEl.offsetWidth, h = noteEl.offsetHeight;
    noteEl.style.left = Math.max(12, Math.min(r.left, innerWidth - w - 16)) + 'px';
    noteEl.style.top = (r.bottom + h + 16 > innerHeight ? r.top - h - 10 : r.bottom + 10) + 'px';
    btn.classList.add('is-on'); btn.setAttribute('aria-expanded', 'true');
    noteFor = btn;
  }
  function closeNote() {
    noteEl.hidden = true;
    if (noteFor) { noteFor.classList.remove('is-on'); noteFor.setAttribute('aria-expanded', 'false'); }
    noteFor = null;
  }
  document.addEventListener('click', e => {
    const term = e.target.closest('.term');
    if (term) { openNote(term); return; }
    if (!e.target.closest('.note')) closeNote();
  });
  addEventListener('scroll', closeNote, { passive: true });

  /* ---------- search and keys ---------- */
  const find = document.getElementById('find');
  find.addEventListener('input', () => { state.query = find.value.trim().toLowerCase(); renderRows(); });
  find.addEventListener('keydown', e => {
    if (e.key === 'Enter') { const first = rows.querySelector('.row'); if (first) { first.click(); } }
  });

  document.addEventListener('keydown', e => {
    if (e.key === '/' && document.activeElement !== find) { e.preventDefault(); find.focus(); find.select(); return; }
    if (e.key === 'Escape') {
      if (noteFor) { const b = noteFor; closeNote(); b.focus(); return; }
      if (document.activeElement === find && find.value) { find.value = ''; state.query = ''; renderRows(); return; }
      if (state.open) { const name = state.open; state.open = null; renderRows(); focusRow(name); return; }
      if (state.target) { setTarget(state.target); return; }
    }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && document.activeElement?.classList.contains('row')) {
      e.preventDefault();
      const all = [...rows.querySelectorAll('.row')];
      const k = all.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1);
      all[Math.max(0, Math.min(all.length - 1, k))]?.focus();
    }
  });

  addEventListener('resize', () => placeBand(bandFix, state.target ? T.findIndex(t => t.id === state.target) : -1));

  renderRuler();
  renderRows();
})();
