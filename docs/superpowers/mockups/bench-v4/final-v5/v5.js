/* The bench, v5: reading order. Inputs on top (dose, then time), the rose on the left, the figure on the right with
   one callout per region, joined to it by a leader.

   Arithmetic: ../model.js (window.BenchModel). Drug knowledge: ../data/quetiapine.js (window.BENCH). Figures:
   ../figures/*.js (window.BenchFigures). View metadata (walls, lit inks, region fills): ../bench-meta.js.

   The plate (plateLayout), on screens wide enough for it: the owner's arrangement (2026-10-14). The front and striatal
   regions stand in a column to the brain's left, the hypothalamus and amygdala in one to its right; both columns start level
   with the top of the figure and spread to the foot of the stage, and the brain takes the width between them. Every callout
   is set left, its name first, and its leader lands on the name. Where the brain would come out narrower than PLATE_MIN,
   the solver below lays the page out instead.

   The placed layout (the solver, layout). Each callout's box is measured with every symptom shown, so it never moves when the dose
   or time changes; positions are found once per screen size (on load and after a resize settles). The figure is rasterised
   into an occupancy grid (its silhouette and solid bodies) and the circuit routes into a second grid. Each box goes in the
   free cell that gives it the cheapest leader:
     cost   length (a 45 degree run at 1.25 x, a run over the drawing 0.75 more), 10 per turn, 300 per circuit route crossed, 400 for passing within 16 px of
            another region's node; a leader may never cross another leader or run through a box
     sides  SIDES names the side of each region its box may sit on, in order of preference (prefrontal to the front,
            striatum and hypothalamus up, accumbens and amygdala down; body organs to the right)
     shape  every leader runs only at 0, 45 and 90 degrees: it leaves its region straight and turns once (at 45 or 90
            degrees), landing on a short horizontal shoulder level with the symptom row nearest the region (octi, ortho;
            plate convention). EXIT fixes a region's leaving direction (the hypothalamus leaves upward)
   Placement is greedy, so five orders are tried and the cheapest kept. The figure is drawn as large as the free space
   allows: every scale from full size down to 50% is tried, a smaller figure costing 2.5 px of leader per px of width given
   up. Two passes: strict sides, then any side (own sides preferred). Below the plate, desktop sizes from 1440 x 900 are
   laid out by the first pass; 1280 x 720 and 1366 x 768 need the second. */
(function () {
  'use strict';

  var M = window.BenchModel, D = window.BENCH, FIGS = window.BenchFigures, META = window.BenchMeta;
  var DRUG = document.body.getAttribute('data-drug') || 'quetiapine';
  var drug = M.drugOf(DRUG);
  var NS = 'http://www.w3.org/2000/svg';
  var ACT = { an: 'var(--act-an)', pa: 'var(--act-pa)', ri: 'var(--act-ri)', ag: 'var(--act-ag)' };
  var FIG_KEYS = { mind: 'brainGrays', body: 'bodyGrays' };
  var STACK = window.matchMedia('(max-width: 1099px), (max-height: 699px)');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var S = { dose: M.K.doseDefault, t: M.K.timeDefaultH, view: 'mind', names: false };
  var held = null, hover = null;

  function $(s) { return document.querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function svgEl(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function el(tag, cls, parent, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function f1(n) { return String(Math.round(n * 10) / 10); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function richText(host, markup) {
    clear(host);
    String(markup || '').split(/(<b>|<\/b>)/).reduce(function (bold, p) {
      if (p === '<b>') return true;
      if (p === '</b>') return false;
      if (p) host.appendChild(bold ? el('b', '', null, p) : document.createTextNode(p));
      return bold;
    }, false);
  }
  function ink(key, part) {
    var f = META.figureLit && META.figureLit[key];
    return f && f[part] ? f[part] : (ACT[key] || 'var(--brass)');
  }

  /* ---------- the wall: the drug class's Archive room ---------- */
  document.documentElement.setAttribute('data-ground', (META.ground.byClass[drug.class]) || 'atrium');

  /* =================================================================== the rose */
  var CC = 150, R0 = 20, RMAX = 140, LABEL_R = 158, VB0 = -30, VBW = 360;
  var SLOTS = M.roseSlots(DRUG), TARGETS = D.targets;
  var petals = {}, labels = {}, liveE = TARGETS.map(function () { return 0; }), tween = null;
  function pt(a, r) { return [CC + r * Math.cos(a), CC + r * Math.sin(a)]; }
  function P(p) { return f1(p[0]) + ' ' + f1(p[1]); }
  function wedge(a0, a1, r) {
    var A = pt(a0, R0), B = pt(a0, r), C = pt(a1, r), E = pt(a1, R0), big = (a1 - a0) > Math.PI ? 1 : 0;
    return 'M' + P(A) + ' L' + P(B) + ' A' + f1(r) + ' ' + f1(r) + ' 0 ' + big + ' 1 ' + P(C) + ' L' + P(E) + ' A' + R0 + ' ' + R0 + ' 0 ' + big + ' 0 ' + P(A) + ' Z';
  }
  function ringR(p) { return R0 + M.ringR(p) * (RMAX - R0); }
  function place(node, x, y) { node.style.left = ((x - VB0) / VBW * 100) + '%'; node.style.top = ((y - VB0) / VBW * 100) + '%'; }

  function buildRose() {
    var svg = $('#rose'), layer = $('#roselayer');
    svg.setAttribute('viewBox', [VB0, VB0, VBW, VBW].join(' '));
    clear(svg); clear(layer);
    [5, 6, 7, 8, 9, 9.8].forEach(function (p) { svgEl('circle', { class: 'ring' + (p === 5 || p === 9.8 ? ' outer' : ''), cx: CC, cy: CC, r: f1(ringR(p)) }, svg); });
    SLOTS.forEach(function (s) {
      var e = s.center + s.half, a = pt(e, R0), b = pt(e, RMAX);
      svgEl('line', { class: 'spoke', x1: f1(a[0]), y1: f1(a[1]), x2: f1(b[0]), y2: f1(b[1]) }, svg);
    });
    /* the ring numbers sit on the radial furthest from every spoke */
    var best = -Math.PI / 2, bestD = -1;
    for (var a = -0.62 * Math.PI; a <= -0.38 * Math.PI; a += 0.005) {
      var d = Infinity;
      SLOTS.forEach(function (s) { var x = Math.abs(a - (s.center + s.half)) % (2 * Math.PI); d = Math.min(d, x, 2 * Math.PI - x); });
      if (d > bestD) { bestD = d; best = a; }
    }
    [6, 7, 8, 9].forEach(function (p) { var r = ringR(p) + 9, t = el('span', 'tick t' + p, layer, String(p)); place(t, CC + r * Math.cos(best), CC + r * Math.sin(best)); });
    var g = svgEl('g', {}, svg);
    petals = {}; labels = {};
    TARGETS.forEach(function (t, i) {
      var role = drug.role[t.id];
      if (!role) return;
      var p = svgEl('path', { class: 'petal', fill: ACT[role.act], 'data-t': t.id }, g);
      petals[t.id] = p;
      var slot = SLOTS[i], cx = Math.cos(slot.center);
      var b = el('button', 'lbl ' + (Math.abs(cx) < 0.3 ? 'a-middle' : cx > 0 ? 'a-start' : 'a-end'), layer, t.label);
      b.type = 'button';
      b.dataset.t = t.id;
      b.setAttribute('aria-label', M.plain(M.describeTarget(DRUG, t.id)));
      place(b, CC + LABEL_R * cx, CC + LABEL_R * Math.sin(slot.center));
      labels[t.id] = b;
      wireTrace(p, { target: t.id });
      wireTrace(b, { target: t.id });
    });
  }
  /* the rose's size is CSS's (v5.css .rose-box is a size container): it always fits its box, whatever the box does */
  function paintRose(e) {
    TARGETS.forEach(function (t, i) {
      var p = petals[t.id];
      if (!p) return;
      var s = SLOTS[i];
      p.setAttribute('d', e[i] > M.K.paintFloor ? wedge(s.center - s.half * 0.86, s.center + s.half * 0.86, R0 + M.petalFraction(DRUG, t.id, e[i]) * (RMAX - R0)) : '');
      /* a label fades with its petal (v5.css .lbl.gone), never pops */
      labels[t.id].classList.toggle('gone', !(e[i] > 0) && !(tween && tween.to[i] > 0));
    });
  }
  function roseTo(target) {
    if (reduce) { liveE = target.slice(); paintRose(liveE); return; }
    var from = liveE.slice(), t0 = performance.now();
    if (tween) cancelAnimationFrame(tween.raf);
    tween = { to: target };
    (function step(now) {
      var k = Math.min(1, (now - t0) / M.K.tweenMs), q = M.ease3(k);
      liveE = from.map(function (v, i) { return v + (target[i] - v) * q; });
      paintRose(liveE);
      if (k < 1) tween.raf = requestAnimationFrame(step); else { tween = null; paintRose(liveE); }
    })(t0);
  }

  /* the key: the action colours this drug uses, the two shapes, and what a petal's length means */
  var CIRCLE = 'M-7 0 A7 7 0 1 0 7 0 A7 7 0 1 0 -7 0 Z', DIAMOND = 'M0 -8 L8 0 L0 8 L-8 0 Z';
  /* a mark fills from the bottom by area, not by height, so an effect 30% built shows 30% of the shape inked (a circle or a
     diamond holds little area near its bottom point). Returns the fill's top and height in the mark's own units */
  function fillOf(adv, b) {
    var hh = adv ? 8 : 7, h;
    b = Math.max(0, Math.min(1, b));
    if (adv) h = b <= 0.5 ? Math.sqrt(b / 2) : 1 - Math.sqrt((1 - b) / 2);
    else {
      var lo = 0, hi = 1;
      for (var i = 0; i < 24; i++) {
        var mid = (lo + hi) / 2, th = 2 * Math.acos(1 - 2 * mid);
        if ((th - Math.sin(th)) / (2 * Math.PI) < b) lo = mid; else hi = mid;
      }
      h = (lo + hi) / 2;
    }
    return [hh - 2 * hh * h, 2 * hh * h];
  }
  function buildKey() {
    var k = $('#key'); clear(k);
    /* two columns that share their top line: what each colour does, and what each mark means */
    var acts = el('div', 'key-col', k), marks = el('div', 'key-col', k);
    M.roseKeyItems(DRUG).forEach(function (it) {
      var s = el('span', 'it', acts);
      el('i', 'sw', s).style.setProperty('--c', ACT[it.key]);
      el('span', '', s, cap(it.verb));
    });
    /* the shapes are drawn as they look when the effect is fully there; the third shows one still building */
    [[CIRCLE, 'relieves', 1], [DIAMOND, 'can cause', 1], [CIRCLE, 'building', 0.45]].forEach(function (pr, i) {
      var s = el('span', 'it', marks), v = svgEl('svg', { viewBox: '-10 -10 20 20', 'aria-hidden': 'true' }, s);
      var cp = svgEl('clipPath', { id: 'kc' + i }, svgEl('defs', {}, v));
      svgEl('path', { d: pr[0] }, cp);
      var kf = fillOf(pr[0] === DIAMOND, pr[2]);
      svgEl('rect', { class: 'kf', x: -10, y: f1(kf[0]), width: 20, height: f1(kf[1]), 'clip-path': 'url(#kc' + i + ')' }, v);
      svgEl('path', { d: pr[0] }, v);
      el('span', '', s, cap(pr[1]));
    });
    el('p', 'len', k, 'A longer petal binds more tightly (rings: pKi).');
  }

  /* =================================================================== the inputs */
  /* the dose rail runs from 0 (nothing taken) to the model's maximum, in the model's steps, so its first stop after 0 is the
     drug's lowest starting dose (the lowest dose at which any target is engaged: 25 mg for quetiapine). The model's own
     range (25 to 800) is the v3 bench's and stays as it is for archive/final/; this page keeps its own fraction */
  var DOSE_MAX = M.K.doseMax, DOSE_START = Math.min.apply(null, Object.keys(drug.role).map(function (k) { return drug.role[k].from; }));
  function doseF(d) { return d / DOSE_MAX; }
  var TW = 1000, TB = 98, TK = 68, area, curve, markers = [];
  function ticks(host, list) {
    clear(host);
    list.forEach(function (pr, i) {
      var s = el('span', i === 0 ? 'first' : i === list.length - 1 ? 'last' : '', host, pr[1]);
      s.style.setProperty('--f', String(pr[0]));
    });
  }
  function buildInputs() {
    ticks($('#dose-ticks'), [[0, '0'], [doseF(200), '200'], [doseF(400), '400'], [doseF(600), '600'], [1, '800']]);
    var dr = $('#dose');
    dr.min = '0'; dr.max = String(DOSE_MAX); dr.step = String(M.K.doseStep);
    /* the starting dose is marked on the rail: a short brass tick, named for assistive technology in the value text */
    var st = el('span', 'start', dr.parentNode);
    st.style.setProperty('--f', String(doseF(DOSE_START)));
    st.title = 'Lowest starting dose, ' + DOSE_START + ' mg';
    ticks($('#time-ticks'), M.timeTicks());
    var svg = $('#track'); clear(svg);
    markers = M.pkMarkers(DRUG).map(function (m) { var x = f1(m.x * TW); return svgEl('line', { class: 'marker', x1: x, x2: x, y1: 0, y2: TB }, svg); });
    area = svgEl('path', { class: 'area' }, svg);
    curve = svgEl('path', { class: 'curve' }, svg);
    var pk = $('#pk'); clear(pk);
    M.pkMarkers(DRUG).forEach(function (m) { el('span', '', pk, cap(m.text)).style.setProperty('--x', String(m.x)); });
    $('#dose').addEventListener('input', function (e) { S.dose = +e.target.value; changed(); });
    $('#time').addEventListener('input', function (e) { S.t = M.hoursOfSlider(+e.target.value); changed(); });
    /* keys move by steps a person would choose. The time rail has 1000 steps along its log axis, so an arrow moves to the
       next clean time (1, 2, 3, 4, 6, 8, 12, 18 hours, then whole days, then whole weeks) and Page Up and Page Down to the
       next labelled tick; on the dose rail Page Up and Page Down move 100 mg. Home and End keep their native meaning */
    $('#time').addEventListener('keydown', function (e) {
      var dir = { ArrowRight: 1, ArrowUp: 1, PageUp: 2, ArrowLeft: -1, ArrowDown: -1, PageDown: -2 }[e.key];
      if (!dir) return;
      e.preventDefault();
      var list = Math.abs(dir) > 1 ? T_TICKS : T_STOPS, t = S.t;
      var next = dir > 0 ? list.filter(function (h) { return h > t * 1.001; })[0] : list.filter(function (h) { return h < t * 0.999; }).pop();
      if (next == null) return;
      S.t = next; e.target.value = String(M.sliderOf(next)); changed();
    });
    $('#dose').addEventListener('keydown', function (e) {
      if (e.key !== 'PageUp' && e.key !== 'PageDown') return;
      e.preventDefault();
      S.dose = Math.max(0, Math.min(DOSE_MAX, S.dose + (e.key === 'PageUp' ? 100 : -100)));
      e.target.value = String(S.dose); changed();
    });
  }
  var T_STOPS = [1, 2, 3, 4, 6, 8, 12, 18, 24, 48, 72, 96, 120, 144, 168, 336, 504, 672, 840, 1008, 1176, 1344];
  var T_TICKS = [1, 24, 168, 1344];
  /* a change from either rail: draw it now, and once the hand stops (700 ms) say what came and went, for a screen reader
     (the rail itself already speaks its new value) */
  var sayBase = null, sayT = 0;
  function changed() {
    if (!sayBase) sayBase = (lastOn || []).slice();
    render();
    clearTimeout(sayT);
    sayT = setTimeout(sayChange, 700);
  }
  function sayChange() {
    var base = sayBase || [], now = lastOn || [];
    sayBase = null;
    var lab = function (id) { return symEls[id] ? symEls[id].label.toLowerCase() : null; };
    var came = now.filter(function (id) { return base.indexOf(id) < 0; }).map(lab).filter(Boolean);
    var went = base.filter(function (id) { return now.indexOf(id) < 0; }).map(lab).filter(Boolean);
    var parts = [];
    if (came.length) parts.push('Now showing ' + names3(came) + '.');
    if (went.length) parts.push('Gone: ' + names3(went) + '.');
    if (parts.length) say(parts.join(' '));
  }
  function say(text) { $('#say').textContent = text; }
  function renderInputs(snap) {
    $('#dose-n').textContent = String(snap.dose);
    $('#dose').setAttribute('aria-valuetext', snap.dose === 0 ? 'None' : snap.doseValueText + (snap.dose === DOSE_START ? ', the lowest starting dose' : ''));
    $('#dose').parentNode.style.setProperty('--f', String(doseF(snap.dose)));
    $('#time-n').textContent = String(snap.timeReadout.value);
    $('#time-u').textContent = snap.timeReadout.label;
    $('#time').setAttribute('aria-valuetext', snap.timeValueText);
    $('#time').parentNode.style.setProperty('--f', String(snap.timeSlider / M.K.sliderSteps));
    var pts = snap.sparkline, d = '';
    pts.forEach(function (p, i) { d += (i ? 'L' : 'M') + f1(p.x * TW) + ' ' + f1(TB - p.y * TK); });
    curve.setAttribute('d', d);
    area.setAttribute('d', pts.length > 1 ? d + ' L' + f1(pts[pts.length - 1].x * TW) + ' ' + TB + ' L' + f1(pts[0].x * TW) + ' ' + TB + ' Z' : '');
  }

  /* =================================================================== the figure */
  var VB = null, circ = {}, nodes = {}, srcs = {}, groups = [], cos = {}, symEls = {};
  function figKey() { return FIG_KEYS[S.view]; }
  function figMeta() { return META.figures[figKey()] || { fill: {} }; }
  function groupsFor(view) {
    var items = view === 'mind' ? drug.mind : drug.body;
    var order = view === 'mind' ? drug.regions.map(function (r) { return { id: r.id, label: r.label }; })
      : (drug.bodyOrder || drug.organs.map(function (o) { return o.id; })).map(function (id) {
        var o = drug.organs.filter(function (x) { return x.id === id; })[0]; return { id: id, label: o ? o.label : id };
      });
    return order.filter(function (g) { return items.some(function (s) { return s.region === g.id; }); })
      .map(function (g) { g.items = items.filter(function (s) { return s.region === g.id; }); return g; });
  }
  function fitViewBox(svg, F) {
    var g = svg.querySelector('g'), zones = $$('.zone', svg);
    zones.forEach(function (z) { z.style.display = 'none'; });
    var b = null;
    try { b = g.getBBox(); } catch (e) { b = null; }
    zones.forEach(function (z) { z.style.display = ''; });
    if (!b || !b.width) return F.viewBox.slice();
    return [b.x, b.y, b.width, b.height];
  }
  function mountFigure() {
    var svg = $('#fig'), F = FIGS[figKey()], meta = figMeta();
    clear(svg);
    svgEl('title', { id: 'figtitle' }, svg).textContent = meta.title || '';
    svg.insertAdjacentHTML('beforeend', F.markup);
    VB = fitViewBox(svg, F);
    svg.setAttribute('viewBox', VB.join(' '));
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    $('#bench').dataset.view = S.view;
    circ = {}; nodes = {}; srcs = {};
    groups = groupsFor(S.view);
    var nodeG;
    if (S.view === 'mind') {
      var cg = svgEl('g', { class: 'circuits' }, svg);
      drug.regions.forEach(function (r) {
        var d = F.routes[r.source + '-' + r.id], g = svgEl('g', { class: 'circ' }, cg);
        if (d) { svgEl('path', { class: 'circ-base', d: d }, g); svgEl('path', { class: 'circ-lit', d: d }, g); }
        circ[r.id] = g;
      });
      nodeG = svgEl('g', {}, svg);
      drug.regions.forEach(function (r) {
        var a = F.anchors[r.source];
        if (a && !srcs[r.source]) srcs[r.source] = svgEl('circle', { class: 'node src', cx: a[0], cy: a[1], r: 4 }, nodeG);
      });
    } else nodeG = svgEl('g', {}, svg);
    groups.forEach(function (g) {
      var a = F.anchors[g.id];
      if (a) nodes[g.id] = svgEl('circle', { class: 'node', cx: a[0], cy: a[1], r: S.view === 'mind' ? 5 : 10 }, nodeG);
    });
    $('#credit').textContent = (meta.creditShort || F.credit || '').replace(/H\. V\. Carter/g, 'H. V. Carter');
    buildCallouts();
  }

  /* one callout per region: its name (shown on request, or while traced), then its symptoms. What the drug treats leads:
     the symptoms it relieves come first at full size; what it can cause follows, one type step down, after a short rule */
  function buildCallouts() {
    var host = $('#callouts'); clear(host); clear($('#leaders'));
    $$('.fig-num', $('#figbox')).forEach(function (n) { n.remove(); });
    cos = {}; symEls = {};
    groups.forEach(function (g, gi) {
      var co = el('div', 'co off', host);
      co.dataset.g = g.id;
      var name = el('p', 'co-name', co);
      el('span', 'n', name, String(gi + 1));
      name.appendChild(document.createTextNode(cap(g.label)));
      var list = el('div', 'co-list', co);
      g.items.filter(function (s) { return !s.adv; }).concat(g.items.filter(function (s) { return s.adv; })).forEach(function (s) {
        var row = el('div', 'sym' + (s.adv ? ' adv' : ''), list);
        var b = el('button', '', row);
        b.type = 'button';
        b.dataset.s = s.id;
        var mk = el('span', 'mk', b);
        var v = svgEl('svg', { viewBox: '-11 -11 22 22', 'aria-hidden': 'true' }, mk);
        var cp = svgEl('clipPath', { id: 'cp-' + s.id }, svgEl('defs', {}, v));
        var shape = s.adv ? DIAMOND : CIRCLE;
        svgEl('path', { d: shape }, cp);
        svgEl('rect', { class: 'f', x: -11, y: 11, width: 22, height: 0, 'clip-path': 'url(#cp-' + s.id + ')' }, v);
        svgEl('path', { class: 'o', d: shape }, v);
        el('span', 'lb', b, s.label);
        wireTrace(b, { symptom: s.id });
        symEls[s.id] = { row: row, btn: b, adv: !!s.adv, label: s.label };
      });
      var num = el('span', 'fig-num', $('#figbox'), String(gi + 1));
      num.dataset.g = g.id;
      /* the leader and its pin live as long as the callout: layout() moves them, so a resize never replays the entrance */
      var line = svgEl('polyline', { class: 'ld', pathLength: '1' }, $('#leaders'));
      var pin = svgEl('circle', { class: 'pin', r: PIN_R }, $('#leaders'));
      cos[g.id] = { el: co, name: name, num: num, items: g.items, line: line, pin: pin };
    });
  }

  /* ---------- layout: the figure as large as the callouts allow ---------- */
  var occ = null, placed = {};
  function anchorPx(id, fx, fy, k) {
    var a = FIGS[figKey()].anchors[id];
    return [fx + (a[0] - VB[0]) * k, fy + (a[1] - VB[1]) * k];
  }
  /* the occupancy grid: the figure's silhouette and solid bodies, rasterised at 4 px cells, with a prefix sum */
  var CELL = 4;
  /* the sides a region's callout may sit on. A side names where the box is, seen from the region: 'bottom' means the leader
     arrives at the box's bottom edge, so the box is above the region. Mind: prefrontal to the front (left); striatum and
     hypothalamus upward through the hemisphere; accumbens and amygdala down and out of the base. Body: to the right. */
  var SIDES = {
    mind: { pfc: ['right', 'bottom'], str: ['bottom', 'right'], hyp: ['bottom', 'left'], nac: ['top', 'right'], amy: ['top'] },
    body: { head: ['left'], heart: ['left'], gut: ['left'], metab: ['left'] }
  };
  /* a leader is drawn the way an anatomical plate draws one: it leaves its region on the vertical or the horizontal, turns
     once at 45 degrees, and lands on a short horizontal shoulder level with the symptom nearest the region. Only 0, 45 and
     90 degree runs, so every leader on the plate shares one set of angles. */
  var SHOULDER = 18, LAND_GAP = 6, PIN_R = 7;
  /* regions whose leader must leave in one direction. The hypothalamus leaves upward, then runs across to its callout
     (the owner's bent leader, 2026-10-13): a leader straight across from it would cross the back of the hemisphere */
  var EXIT = { mind: { hyp: 'up' } }, RISE = 40;   /* the first run is at least RISE px, so the turn reads as a bend, not a kink */
  /* from a to s turning once at a right angle: vertical first, then horizontal */
  function ortho(a, s) {
    return Math.abs(s[1] - a[1]) < 0.5 || Math.abs(s[0] - a[0]) < 0.5 ? [a, s] : [a, [a[0], s[1]], s];
  }
  function leavesAs(pts, dir) {
    var p = pts[0], q = pts[1], dx = q[0] - p[0], dy = q[1] - p[1];
    return dir === 'up' ? Math.abs(dx) < 0.5 && dy < -RISE : dir === 'down' ? Math.abs(dx) < 0.5 && dy > RISE : true;
  }
  /* from a to s in at most two runs: straight first (vertical or horizontal), then 45 degrees; or the other way round */
  function octi(a, s, diagFirst) {
    var dx = s[0] - a[0], dy = s[1] - a[1], ax = Math.abs(dx), ay = Math.abs(dy), sx = Math.sign(dx), sy = Math.sign(dy), m = Math.min(ax, ay);
    var mid = diagFirst ? [a[0] + sx * m, a[1] + sy * m]
      : ay >= ax ? [a[0], a[1] + sy * (ay - ax)] : [a[0] + sx * (ax - ay), a[1]];
    var pts = [a];
    if (Math.hypot(mid[0] - a[0], mid[1] - a[1]) > 0.5 && Math.hypot(s[0] - mid[0], s[1] - mid[1]) > 0.5) pts.push(mid);
    pts.push(s);
    return pts;
  }
  function rasterise(W, H, fx, fy, k, pad) {
    var cw = Math.ceil(W / CELL), ch = Math.ceil(H / CELL);
    var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    var ctx = cv.getContext('2d');
    ctx.setTransform(k / CELL, 0, 0, k / CELL, (fx - VB[0] * k) / CELL, (fy - VB[1] * k) / CELL);
    ctx.lineWidth = (pad * 2) / k; ctx.lineJoin = 'round';
    $$('#fig clipPath path, #fig .contour, #fig .mask').forEach(function (p) {
      if (p.closest('clipPath') && !/brain-clip|inside/.test(p.closest('clipPath').id)) return;
      var d = p.getAttribute('d'); if (!d) return;
      var path = new Path2D(d);
      ctx.fill(path); ctx.stroke(path);
    });
    var data = ctx.getImageData(0, 0, cw, ch).data, sum = new Int32Array((cw + 1) * (ch + 1));
    for (var y = 0; y < ch; y++) {
      var row = 0;
      for (var x = 0; x < cw; x++) {
        row += data[(y * cw + x) * 4 + 3] > 40 ? 1 : 0;
        sum[(y + 1) * (cw + 1) + x + 1] = sum[y * (cw + 1) + x + 1] + row;
      }
    }
    return { cw: cw, ch: ch, sum: sum };
  }
  /* the circuit routes, rasterised on their own: a leader that crosses one is costly (it reads as part of the circuit) */
  function routeGrid(W, H, fx, fy, k) {
    var F = FIGS[figKey()], cw = Math.ceil(W / CELL), ch = Math.ceil(H / CELL);
    var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    var ctx = cv.getContext('2d');
    ctx.setTransform(k / CELL, 0, 0, k / CELL, (fx - VB[0] * k) / CELL, (fy - VB[1] * k) / CELL);
    ctx.lineWidth = 6 / k;
    Object.keys(F.routes || {}).forEach(function (r) { ctx.stroke(new Path2D(F.routes[r])); });
    var d = ctx.getImageData(0, 0, cw, ch).data, g = new Uint8Array(cw * ch);
    for (var i = 0; i < g.length; i++) g[i] = d[i * 4 + 3] > 40 ? 1 : 0;
    return { cw: cw, ch: ch, g: g };
  }
  function crossings(rg, a, b) {
    var n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3), c = 0, prev = 1;
    for (var i = 0; i <= n; i++) {
      var x = Math.floor((a[0] + (b[0] - a[0]) * i / n) / CELL), y = Math.floor((a[1] + (b[1] - a[1]) * i / n) / CELL);
      var v = x >= 0 && y >= 0 && x < rg.cw && y < rg.ch ? rg.g[y * rg.cw + x] : 0;
      if (v && !prev) c++;
      prev = v;
    }
    return c;
  }
  function busy(o, x, y, w, h) {
    var x0 = Math.max(0, Math.floor(x / CELL)), y0 = Math.max(0, Math.floor(y / CELL));
    var x1 = Math.min(o.cw, Math.ceil((x + w) / CELL)), y1 = Math.min(o.ch, Math.ceil((y + h) / CELL));
    if (x1 <= x0 || y1 <= y0) return 0;
    var W1 = o.cw + 1;
    return o.sum[y1 * W1 + x1] - o.sum[y0 * W1 + x1] - o.sum[y1 * W1 + x0] + o.sum[y0 * W1 + x0];
  }
  /* the point of a box nearest an anchor, and which side it is on */
  function attach(r, a) {
    var x = Math.max(r.x, Math.min(r.x + r.w, a[0])), y = Math.max(r.y, Math.min(r.y + r.h, a[1]));
    /* the side is the direction the anchor mostly lies in: a box well to the right of its anchor is entered from the left even if
       the anchor is a little above or below it */
    var dx = a[0] < r.x ? r.x - a[0] : a[0] > r.x + r.w ? a[0] - r.x - r.w : 0;
    var dy = a[1] < r.y ? r.y - a[1] : a[1] > r.y + r.h ? a[1] - r.y - r.h : 0;
    var side = dx > dy ? (a[0] < r.x ? 'left' : 'right') : (a[1] < r.y ? 'top' : 'bottom');
    return { x: x, y: y, side: side };
  }
  function segX(p1, p2, p3, p4) {
    function o(a, b, c) { return Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])); }
    return o(p1, p2, p3) !== o(p1, p2, p4) && o(p3, p4, p1) !== o(p3, p4, p2);
  }
  function segHitsRect(p, q, r, m) {
    var R = { x: r.x - m, y: r.y - m, w: r.w + 2 * m, h: r.h + 2 * m };
    if (Math.max(p[0], q[0]) < R.x || Math.min(p[0], q[0]) > R.x + R.w || Math.max(p[1], q[1]) < R.y || Math.min(p[1], q[1]) > R.y + R.h) return false;
    var c = [[R.x, R.y], [R.x + R.w, R.y], [R.x + R.w, R.y + R.h], [R.x, R.y + R.h]];
    for (var i = 0; i < 4; i++) if (segX(p, q, c[i], c[(i + 1) % 4])) return true;
    return (p[0] > R.x && p[0] < R.x + R.w && p[1] > R.y && p[1] < R.y + R.h);
  }
  function rectsHit(a, b, m) { return a.x < b.x + b.w + m && b.x < a.x + a.w + m && a.y < b.y + b.h + m && b.y < a.y + a.h + m; }

  function measure() {
    var out = {};
    Object.keys(cos).forEach(function (id) {
      var c = cos[id].el;
      /* no transitions while measuring, nor while the measure styles come off: a row's padding animates (v5.css), and a
         measure taken mid-transition reads the box too short */
      c.classList.add('notrans', 'measure');
      c.style.left = '0px'; c.style.top = '0px'; c.style.width = ''; c.style.height = '';
      /* the first and last rows' heights: a leader lands on the middle of one, and a side effect's row is shorter */
      var rows = c.querySelectorAll('.sym'), first = rows[0], last = rows[rows.length - 1];
      /* and the name: the middle of its line, and how far its text runs (a plate leader lands at the end of the name) */
      var nm = cos[id].name, rg = document.createRange(); rg.selectNodeContents(nm);
      out[id] = { w: Math.ceil(c.offsetWidth) + 2, h: Math.ceil(c.offsetHeight), top: first ? first.offsetHeight : 44, bot: last ? last.offsetHeight : 44,
        nameMid: nm.offsetTop + nm.offsetHeight / 2, nameW: Math.ceil(rg.getBoundingClientRect().width) };
      c.classList.remove('measure');
      void c.offsetHeight;
      c.classList.remove('notrans');
    });
    return out;
  }
  /* the cost of a leader path (a list of points), or null when it may not be drawn. It pays for its length, for each circuit
     route it crosses, for its runs over the drawing and for passing another region's node; it reaches its own box only by
     the shoulder. None of this depends on the other boxes, so a solve works it out once for all its placement orders */
  function scorePath(pts, id, r, anchors, rg, o) {
    var cost = 0, i;
    for (i = 1; i < pts.length; i++) {
      var p = pts[i - 1], q = pts[i], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      /* a 45 degree run costs a little more than a straight one, and each turn costs 10 px */
      var diag = Math.abs(q[0] - p[0]) > 0.5 && Math.abs(q[1] - p[1]) > 0.5;
      cost += len * (diag ? 1.25 : 1) + (i > 1 ? 10 : 0) + 300 * crossings(rg, p, q);
      /* a run over the drawing costs 0.75 again: the leader leaves the figure by the shortest way it can */
      for (var t = 4; t < len; t += 8) if (busy(o, p[0] + (q[0] - p[0]) * t / len - 1, p[1] + (q[1] - p[1]) * t / len - 1, 2, 2)) cost += 6;
      if (i < pts.length - 1 && segHitsRect(p, q, r, 4)) return null;
      for (var g in anchors) {
        if (g === id) continue;
        var c = anchors[g], u = len ? Math.max(0, Math.min(1, ((c[0] - p[0]) * (q[0] - p[0]) + (c[1] - p[1]) * (q[1] - p[1])) / (len * len))) : 0;
        if (Math.hypot(p[0] + u * (q[0] - p[0]) - c[0], p[1] + u * (q[1] - p[1]) - c[1]) < 16) cost += 400;
      }
    }
    return cost < 20 ? null : cost;
  }
  /* whether a leader and its box are clear of the boxes and leaders already placed: a leader may not cross another leader
     or run through a box, and an earlier leader may not run through this box */
  function clearOf(pts, r, rects, leaders) {
    var i, j, m;
    for (i = 1; i < pts.length; i++) {
      for (j = 0; j < rects.length; j++) if (segHitsRect(pts[i - 1], pts[i], rects[j], 8)) return false;
      for (j = 0; j < leaders.length; j++) for (m = 1; m < leaders[j].length; m++) if (segX(pts[i - 1], pts[i], leaders[j][m - 1], leaders[j][m])) return false;
    }
    for (j = 0; j < leaders.length; j++) for (m = 1; m < leaders[j].length; m++) if (segHitsRect(leaders[j][m - 1], leaders[j][m], r, 8)) return false;
    return true;
  }
  /* greedy placement depends on who chooses first, so several orders are tried and the cheapest kept */
  /* cap: a layout costing this much or more cannot win, so a search that reaches it stops (branch and bound) */
  function solve(W, H, box, k, fx, fy, strict, cap) {
    var o = rasterise(W, H, fx, fy, k, 10), rg = routeGrid(W, H, fx, fy, k), anchors = {}, ids = groups.map(function (g) { return g.id; });
    groups.forEach(function (g) { anchors[g.id] = anchorPx(g.id, fx, fy, k); });
    var area = function (id) { return box[id].w * box[id].h; };
    var orders = [
      ids.slice().sort(function (a, b) { return area(b) - area(a); }),
      ids.slice().sort(function (a, b) { return anchors[a][0] - anchors[b][0]; }),
      ids.slice().sort(function (a, b) { return anchors[b][0] - anchors[a][0]; }),
      ids.slice().sort(function (a, b) { return anchors[a][1] - anchors[b][1]; }),
      ids.slice().sort(function (a, b) { return area(a) - area(b); })
    ];
    var best = null, memo = {};
    orders.forEach(function (ord) {
      var r = place1(W, H, box, k, fx, fy, strict, o, rg, anchors, ord, best ? Math.min(cap, best.total) : cap, memo);
      if (r && (!best || r.total < best.total)) best = r;
    });
    return best;
  }
  function place1(W, H, box, k, fx, fy, strict, o, rg, anchors, order, cap, memo) {
    var res = {}, leaders = [], rects = [], total = 0, sides = SIDES[S.view] || {}, exit = EXIT[S.view] || {};
    var creditH = 28, STEP = 8;
    /* every leader runs over the drawing at least as far as its region is from open ground: part of the lower bound */
    var deep = {};
    order.forEach(function (id) {
      var a = anchors[id], d = 0;
      while (d < 400 && !(busy(o, a[0] - d - 1, a[1] - 1, 2, 2) === 0 || busy(o, a[0] + d - 1, a[1] - 1, 2, 2) === 0 ||
        busy(o, a[0] - 1, a[1] - d - 1, 2, 2) === 0 || busy(o, a[0] - 1, a[1] + d - 1, 2, 2) === 0 ||
        busy(o, a[0] - d * 0.7 - 1, a[1] - d * 0.7 - 1, 2, 2) === 0 || busy(o, a[0] + d * 0.7 - 1, a[1] - d * 0.7 - 1, 2, 2) === 0 ||
        busy(o, a[0] - d * 0.7 - 1, a[1] + d * 0.7 - 1, 2, 2) === 0 || busy(o, a[0] + d * 0.7 - 1, a[1] + d * 0.7 - 1, 2, 2) === 0)) d += 4;
      deep[id] = 6 * Math.max(0, Math.floor(d / 8) - 4);
    });
    for (var n = 0; n < order.length; n++) {
      var id = order[n], b = box[id], a = anchors[id], best = null, cands = [];
      /* every free cell, with a lower bound on its leader's cost (the shortest 0/45/90 path); they are tried cheapest bound
         first, and the search stops at the first bound that cannot beat the best leader found */
      for (var y = 0; y + b.h <= H - creditH; y += STEP) {
        for (var x = 0; x + b.w <= W; x += STEP) {
          if (busy(o, x, y, b.w, b.h)) continue;
          var r = { x: x, y: y, w: b.w, h: b.h }, bad = false;
          for (var j = 0; j < rects.length && !bad; j++) if (rectsHit(r, rects[j], 24)) bad = true;
          if (bad) continue;
          var at = attach(r, a);
          /* strict: only the region's own sides (a second choice costs 100 px); otherwise another side costs 240 px */
          var rank = sides[id] ? sides[id].indexOf(at.side) : 0;
          if (rank < 0 && strict) continue;
          var extra = rank >= 0 ? 100 * rank : 240;
          /* the leader lands on the symptom row nearest the region (the box's bottom row if the region is below its middle,
             else its top row), from the box's side nearer the region */
          var end = a[1] > r.y + r.h / 2, rowY = end ? r.y + r.h - b.bot / 2 : r.y + b.top / 2;
          var fromRight = a[0] > r.x + r.w / 2, ex = fromRight ? r.x + r.w + LAND_GAP : r.x - LAND_GAP;
          var Sh = [ex + (fromRight ? SHOULDER : -SHOULDER), rowY];
          var ddx = Math.abs(Sh[0] - a[0]), ddy = Math.abs(Sh[1] - a[1]);
          var lb = Math.max(ddx, ddy) + 0.6 * Math.min(ddx, ddy) + SHOULDER + extra + deep[id];
          if (total + lb >= cap) continue;
          cands.push({ r: r, at: { side: at.side, end: end, fromRight: fromRight }, E: [ex, rowY], Sh: Sh, extra: extra, lb: lb });
        }
      }
      cands.sort(function (p, q) { return p.lb - q.lb; });
      var seen = memo[id] || (memo[id] = {});
      for (var ci = 0; ci < cands.length; ci++) {
        var cd = cands[ci], key = cd.r.x * 8192 + cd.r.y;
        if (best && cd.lb >= best.cost) break;
        /* the three shapes and their costs, worked out once per solve */
        var opts = seen[key];
        if (!opts) {
          opts = seen[key] = [];
          [octi(a, cd.Sh, false), octi(a, cd.Sh, true), ortho(a, cd.Sh)].forEach(function (route) {
            if (exit[id] && !leavesAs(route, exit[id])) return;
            var pts = route.concat([cd.E]), c = scorePath(pts, id, cd.r, anchors, rg, o);
            if (c != null) opts.push({ pts: pts, c: c + cd.extra });
          });
        }
        for (var oi = 0; oi < opts.length; oi++) {
          var op = opts[oi];
          if (total + op.c < cap && (!best || op.c < best.cost) && clearOf(op.pts, cd.r, rects, leaders)) best = { r: cd.r, at: cd.at, pts: op.pts, cost: op.c };
        }
      }
      if (!best) return null;
      res[id] = best; rects.push(best.r); leaders.push(best.pts); total += best.cost;
    }
    return { res: res, anchors: anchors, total: total, k: k, fx: fx, fy: fy };
  }

  /* ---------- the plate: two columns flanking the brain ---------- */
  /* cols: the regions in each column, top to bottom. shape: a leader's shape where the owner chose one in the arrange tool
     (straight: along the vertical or horizontal, then 45 degrees; diag: 45 degrees, then straight); the others take the
     cheapest route that crosses nothing */
  /* level: a region in the second column whose box (and so its name) sits level with one in the first, so the names share
     a line across the brain: the hypothalamus with the prefrontal cortex, the amygdala with the accumbens */
  var PLATE = { mind: { cols: [['pfc', 'str', 'nac'], ['hyp', 'amy']], level: { hyp: 'pfc', amy: 'nac' },
    shape: { str: 'straight', hyp: 'diag', amy: 'diag' } } };
  var PLATE_MIN = 440;   /* px: the narrowest brain the plate will draw; below it the solver lays the page out */
  function plateLayout(W, H, box) {
    var P = PLATE[S.view];
    if (!P) return null;
    var creditH = 28, ar = VB[2] / VB[3], foot = H - creditH;
    var cw = P.cols.map(function (ids) { return Math.max.apply(null, ids.map(function (id) { return box[id].w; })); });
    var colH = P.cols.map(function (ids) { return ids.reduce(function (t, id) { return t + box[id].h; }, 0) + 24 * (ids.length - 1); });
    /* the gap between a column and the brain, and the margin above both (the top of the figure and of each column) */
    var G = Math.round(Math.max(48, Math.min(96, W * 0.05))), y0 = Math.round(H * 0.08);
    if (Math.max.apply(null, colH) > foot - y0) y0 = 0;
    if (Math.max.apply(null, colH) > foot - y0) return null;
    /* the brain at most half the stage's width (as the owner set it), so the plate keeps a margin on wide screens */
    var fw = Math.min(W - cw[0] - cw[1] - 2 * G, (foot - y0) * ar, W * 0.5);
    if (fw < PLATE_MIN) return null;
    var k = fw / VB[2], x0 = Math.round((W - (cw[0] + G + fw + G + cw[1])) / 2), fx = x0 + cw[0] + G, fy = y0;
    var colX = [x0, Math.round(fx + fw + G)];
    /* each column spreads from the top to the foot: first box at the top, last at the foot, even gaps between */
    var rects = {}, anchors = {};
    P.cols.forEach(function (ids, ci) {
      var gap = ids.length > 1 ? (foot - y0 - colH[ci] + 24 * (ids.length - 1)) / (ids.length - 1) : 0, y = y0;
      ids.forEach(function (id) {
        rects[id] = { x: colX[ci], y: Math.round(y), w: cw[ci], h: box[id].h, col: ci };
        y += box[id].h + gap;
      });
    });
    /* the second column takes the first column's lines where it has a partner there, unless that would overlap or pass the foot */
    var lv = P.level || {}, col2 = P.cols[1].map(function (id) { return lv[id] && rects[lv[id]] ? rects[lv[id]].y : rects[id].y; });
    var fits = col2.every(function (y, i) {
      var id = P.cols[1][i], next = col2[i + 1];
      return y + box[id].h <= foot && (next == null || y + box[id].h + 24 <= next);
    });
    if (fits) P.cols[1].forEach(function (id, i) { rects[id].y = col2[i]; });
    groups.forEach(function (g) { anchors[g.id] = anchorPx(g.id, fx, fy, k); });
    var o = rasterise(W, H, fx, fy, k, 10), rg = routeGrid(W, H, fx, fy, k), res = {}, leaders = [], ids = Object.keys(rects);
    /* the leaders the owner shaped go first, so the others route round them */
    ids.sort(function (a, b) { return (P.shape[a] ? 0 : 1) - (P.shape[b] ? 0 : 1); });
    ids.forEach(function (id) {
      var r = rects[id], b = box[id], a = anchors[id], left = r.col === 0, y = r.y + b.nameMid;
      /* the leader comes in level with the name and stops just short of it: at the end of the name in the left column, at
         its start in the right; its shoulder sits outside the box */
      var E = left ? [r.x + b.nameW + LAND_GAP, y] : [r.x - LAND_GAP, y];
      var Sh = left ? [r.x + r.w + LAND_GAP + SHOULDER, y] : [r.x - LAND_GAP - SHOULDER, y];
      var others = ids.filter(function (j) { return j !== id; }).map(function (j) { return rects[j]; });
      var opts = [['straight', octi(a, Sh, false)], ['diag', octi(a, Sh, true)], ['square', ortho(a, Sh)]].map(function (op) {
        var pts = op[1].concat([E]), c = scorePath(pts, id, r, anchors, rg, o);
        return { name: op[0], pts: pts, c: c, ok: c != null && clearOf(pts, r, others, leaders) };
      });
      var mine = opts.filter(function (op) { return op.name === P.shape[id] && op.ok; })[0];
      var ok = opts.filter(function (op) { return op.ok; }).sort(function (p, q) { return p.c - q.c; });
      var any = opts.filter(function (op) { return op.c != null; }).sort(function (p, q) { return p.c - q.c; });
      var pick = mine || ok[0] || any[0] || opts[0];
      res[id] = { r: { x: r.x, y: r.y, w: r.w, h: r.h }, at: { side: left ? 'right' : 'left', end: false, fromRight: false }, pts: pick.pts };
      leaders.push(pick.pts);
    });
    return { res: res, anchors: anchors, k: k, fx: fx, fy: fy, pass: 'plate' };
  }

  function layout() {
    var stage = $('#stage'), fb = $('#figbox'), F = FIGS[figKey()];
    var ar = VB[2] / VB[3];
    if (STACK.matches) {
      stage.classList.remove('flank');
      var w = stage.clientWidth, h = S.view === 'mind' ? w / ar : Math.min(window.innerHeight * 0.7, w / ar);
      var wf = Math.min(w, h * ar);
      fb.style.left = ''; fb.style.top = ''; fb.style.width = wf + 'px'; fb.style.height = (wf / ar) + 'px';
      fb.style.margin = '0 auto';
      Object.keys(cos).forEach(function (id) {
        var c = cos[id], a = F.anchors[id], k = wf / VB[2];
        c.el.style.left = c.el.style.top = c.el.style.width = c.el.style.height = '';
        c.num.style.left = ((a[0] - VB[0]) * k + (S.view === 'mind' ? 0 : 22)) + 'px';
        c.num.style.top = ((a[1] - VB[1]) * k - (S.view === 'mind' ? 16 : 0)) + 'px';
      });
      placed = {};
      render();
      return;
    }
    fb.style.margin = '';
    /* the plate first, measured as the plate sets its callouts (name first); where it does not fit, the solver */
    stage.classList.toggle('flank', !!PLATE[S.view]);
    var W = stage.clientWidth, H = stage.clientHeight, box = measure();
    var sol = plateLayout(W, H, box);
    if (!sol) { stage.classList.remove('flank'); box = measure(); }
    var kMax = Math.min(W / VB[2], (H - 28) / VB[3]);
    /* every scale from full size down to 50% is tried; a smaller figure costs 2.5 px of leader for each px of width it gives up */
    var bestScore = Infinity;
    /* first with every box on its region's own side, then with any side (its own preferred) */
    for (var pass = 0; pass < 2 && !sol; pass++)
    for (var f = 1; f >= 0.5; f -= 0.04) {
      var k = kMax * f, wf2 = VB[2] * k, hf = VB[3] * k;
      /* the figure sits centred across the stage, at the middle, top or bottom */
      var tries = [[(W - wf2) / 2, (H - 28 - hf) / 2], [(W - wf2) / 2, 0], [(W - wf2) / 2, H - 28 - hf]];
      var bestT = null;
      /* the smaller figure's penalty alone already loses: no smaller scale can win either */
      var penalty = 2.5 * (kMax - k) * VB[2];
      if (penalty >= bestScore) break;
      tries.forEach(function (t) {
        var s = solve(W, H, box, k, t[0], t[1], pass === 0, Math.min(bestScore - penalty, bestT ? bestT.total : Infinity));
        if (s && (!bestT || s.total < bestT.total)) bestT = s;
      });
      if (bestT) {
        var score = bestT.total + penalty;
        if (score < bestScore) { bestScore = score; sol = bestT; sol.pass = pass; }
      }
    }
    if (!sol) { placed = {}; render(); return; }
    var k2 = sol.k;
    $('#stage').dataset.pass = String(sol.pass);   /* which found the layout: plate, or the solver's 0 strict, 1 any side (for checks) */
    fb.style.left = sol.fx + 'px'; fb.style.top = sol.fy + 'px';
    fb.style.width = (VB[2] * k2) + 'px'; fb.style.height = (VB[3] * k2) + 'px';
    placed = {};
    Object.keys(sol.res).forEach(function (id) {
      var r = sol.res[id].r, at = sol.res[id].at, a = sol.anchors[id], c = cos[id].el;
      c.style.left = r.x + 'px'; c.style.top = r.y + 'px'; c.style.width = r.w + 'px'; c.style.height = r.h + 'px';
      /* the symptoms sit at the end the leader lands on; the name sits at the far end. A leader landing from the right
         meets right-set rows, marks on the right, the way a plate sets the labels on the figure's left */
      c.classList.toggle('below', at.end);
      c.classList.toggle('rt', at.fromRight);
      /* the leader starts on the pin's ring, not at its centre */
      var pts = sol.res[id].pts.map(function (p) { return p.slice(); }), p0 = pts[0], p1 = pts[1];
      var d0 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
      pts[0] = [p0[0] + (p1[0] - p0[0]) / d0 * PIN_R, p0[1] + (p1[1] - p0[1]) / d0 * PIN_R];
      var line = cos[id].line, dot = cos[id].pin;
      line.setAttribute('points', pts.map(function (p) { return f1(p[0]) + ',' + f1(p[1]); }).join(' '));
      dot.setAttribute('cx', f1(a[0])); dot.setAttribute('cy', f1(a[1]));
      placed[id] = { line: line, dot: dot, at: at, a: a, r: r };
    });
    /* commit the hidden state of any leader not yet shown, then ask for the resting one in the same task: the entrance runs
       even in a tab that is not painting frames */
    void $('#leaders').getBoundingClientRect();
    render();
  }

  /* =================================================================== render */
  function visible(s) { return s.phase === 'arriving' || s.phase === 'present'; }
  /* the pointer or focus previews a trace even while another is held; moving away returns to the held one */
  function traceSets(snap) {
    var ref = hover || held;
    if (!ref) return null;
    if (ref.symptom) {
      var s = snap.symptoms.filter(function (x) { return x.id === ref.symptom; })[0];
      return { targets: s.via, symptoms: [s.id], anchors: [s.region], key: s.colourKey };
    }
    var tr = M.traceFor(DRUG, ref, { dose: S.dose, t: S.t });
    if (!tr) return null;
    var on = tr.symptoms.filter(function (id) { return snap.symptoms.some(function (s) { return s.id === id && visible(s); }); });
    return { targets: tr.targets, symptoms: on, anchors: snap.symptoms.filter(function (s) { return on.indexOf(s.id) >= 0; }).map(function (s) { return s.region; }), key: drug.role[ref.target].act };
  }

  function list(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  /* a list of names in a sentence that has to fit four lines: three names, then how many more */
  function names3(a) { return a.length <= 3 ? list(a) : a.slice(0, 3).join(', ') + ' and ' + (a.length - 3) + ' more'; }
  /* what just left the figure, and why: the last change is said until the next one (Nielsen: visibility of status) */
  var lastOn = null, gone = '';
  function noteChanges(snap) {
    /* only this view's symptoms: the brain view does not report the body's */
    var mine = Object.keys(symEls), here = snap.symptoms.filter(function (s) { return mine.indexOf(s.id) >= 0; });
    var now = here.filter(visible).map(function (s) { return s.id; });
    if (lastOn) {
      var left = here.filter(function (s) { return lastOn.indexOf(s.id) >= 0 && now.indexOf(s.id) < 0; });
      if (left.length) {
        var dose = left.filter(function (s) { return s.phase === 'off'; }), time = left.filter(function (s) { return s.phase !== 'off'; });
        var parts = [];
        if (dose.length && S.dose === 0) parts.push('<b>' + names3(dose.map(function (s) { return s.label; })) + '</b>: no dose, so nothing is bound.');
        else if (dose.length) parts.push('<b>' + names3(dose.map(function (s) { return s.label; })) + '</b>: ' + S.dose + ' mg does not reach ' + list([].concat.apply([], dose.map(function (s) { return s.via; })).filter(function (v, i, a) { return a.indexOf(v) === i; }).map(M.labelOf)) + '.');
        if (time.length) parts.push('<b>' + names3(time.map(function (s) { return s.label; })) + '</b>: not yet, usually from ' + names3(time.map(function (s) { return M.fmtSpan(s.on[0]); })) + '.');
        gone = 'Gone. ' + parts.join(' ');
      } else if (now.length > lastOn.length) gone = '';
    }
    lastOn = now;
  }
  function render() {
    var snap = M.snapshot(DRUG, { dose: S.dose, t: S.t });
    noteChanges(snap);
    renderInputs(snap);
    roseTo(snap.targets.map(function (t) { return t.e; }));
    var tr = traceSets(snap), bySym = {};
    snap.symptoms.forEach(function (s) { bySym[s.id] = s; });

    /* symptoms: shown (full ink) or gone; the mark fills as the effect builds */
    Object.keys(symEls).forEach(function (id) {
      var s = bySym[id], e = symEls[id], on = visible(s);
      e.row.classList.toggle('on', on);
      e.btn.tabIndex = on ? 0 : -1;
      e.btn.setAttribute('aria-hidden', on ? 'false' : 'true');
      e.btn.style.setProperty('--c', ACT[s.colourKey]);
      e.btn.classList.toggle('held', !!held && held.symptom === id);
      e.btn.setAttribute('aria-pressed', String(!!held && held.symptom === id));
      e.btn.setAttribute('aria-label', M.plain(s.sentence));
      /* an effect that has just begun shows a sliver of fill, so it never reads as an empty outline */
      var f = on ? Math.max(0.3, Math.min(1, s.built)) : 0, r = e.btn.querySelector('.f'), fy = fillOf(e.adv, f);
      r.setAttribute('y', f1(fy[0])); r.setAttribute('height', f1(fy[1]));
    });

    /* the short rule that sets what the drug can cause apart: on the first side effect showing, while a symptom it relieves
       shows above it */
    groups.forEach(function (g) {
      var rel = g.items.some(function (s) { return !s.adv && visible(bySym[s.id]); }), first = true;
      g.items.filter(function (s) { return s.adv; }).forEach(function (s) {
        var on = visible(bySym[s.id]);
        symEls[s.id].row.classList.toggle('split', rel && on && first);
        if (on) first = false;
      });
    });

    /* regions: a callout shows when it holds a symptom that is happening; its name shows on request or while traced */
    var meta = figMeta();
    groups.forEach(function (g) {
      var c = cos[g.id], live = g.items.filter(function (s) { return visible(bySym[s.id]); });
      var shown = live.length > 0, traced = !!tr && tr.anchors.indexOf(g.id) >= 0;
      var key = shown ? (traced && tr.key ? tr.key : bySym[live[0].id].colourKey) : null;
      /* a callout that has just appeared plays its entrance: the leader draws out from the region, then the rows unfold
         (v5.css .co.fresh). Rows that arrive in a callout already showing open at once */
      if (shown && !c.wasShown && !reduce) {
        c.el.classList.add('fresh');
        clearTimeout(c.freshT);
        c.freshT = setTimeout(function () { c.el.classList.remove('fresh'); }, 900);
      }
      c.wasShown = shown;
      c.el.classList.toggle('off', !shown && !S.names);
      c.el.classList.toggle('unnamed', !S.names && !traced);
      c.el.classList.toggle('traced', traced);
      c.num.classList.toggle('off', !shown);
      [c.line, c.pin].forEach(function (n) {
        n.classList.toggle('on', shown || S.names);
        /* a leader off the trace goes quiet, so the traced one reads as the path from region to symptom */
        n.classList.toggle('quiet', !shown || (!!tr && !traced));
        n.classList.toggle('traced', traced);
      });
      var dim = !!tr && !traced;
      if (S.view === 'mind') {
        var reg = drug.regions.filter(function (r) { return r.id === g.id; })[0];
        if (circ[g.id]) { circ[g.id].classList.toggle('lit', shown); circ[g.id].classList.toggle('hollow', dim); circ[g.id].style.setProperty('--c', key ? ink(key, 'line') : 'var(--bone)'); }
        if (nodes[g.id]) { nodes[g.id].classList.toggle('lit', shown); nodes[g.id].classList.toggle('hollow', dim); }
        if (reg && srcs[reg.source]) srcs[reg.source].classList.toggle('lit', shown && !dim);
        var fill = meta.fill && document.getElementById(meta.fill[g.id]);
        if (fill) {
          var tint = key ? ink(key, 'tint') : 'var(--bone)';
          fill.classList.toggle('hollow', dim);
          if (fill.classList.contains('projected')) {
            fill.style.setProperty('fill', 'none');
            fill.style.setProperty('stroke', shown ? tint : 'var(--fig-fine, currentColor)');
            fill.style.setProperty('stroke-dasharray', shown ? 'none' : '3 3');
          } else {
            fill.style.setProperty('fill', shown ? 'color-mix(in oklch, ' + tint + ' ' + (g.id === 'pfc' ? 'var(--fig-tint-pfc)' : 'var(--fig-tint)') + ', transparent)' : 'var(--fig-fill, none)');
            if (g.id === 'pfc') { fill.style.setProperty('stroke', shown ? ink(key, 'line') : 'none'); fill.style.setProperty('stroke-width', '1px'); }
          }
        }
      } else {
        if (nodes[g.id]) { nodes[g.id].classList.toggle('lit', shown); nodes[g.id].classList.toggle('hollow', dim); }
        var og = meta.fill && document.getElementById(meta.fill[g.id]);
        if (og) {
          var oi = key ? ink(key, 'organ') : 'var(--brass)';
          og.classList.toggle('hollow', dim);
          og.style.setProperty('--fig-organ-fill', shown ? 'color-mix(in oklch, ' + oi + ' 20%, transparent)' : 'transparent');
          og.style.setProperty('--fig-organ-line', shown ? oi : 'var(--fig-fine, currentColor)');
        }
      }
    });

    /* the rose: outside a trace every petal keeps its colour; in a trace the others go hollow */
    TARGETS.forEach(function (t) {
      if (!petals[t.id]) return;
      var on = !!tr && tr.targets.indexOf(t.id) >= 0;
      petals[t.id].classList.toggle('hollow', !!tr && !on);
      labels[t.id].classList.toggle('on', on);
      labels[t.id].classList.toggle('held', !!held && held.target === t.id);
      labels[t.id].setAttribute('aria-pressed', String(!!held && held.target === t.id));
    });

    /* why: the traced sentence, or what to do */
    var why = $('#why');
    var ref = hover || held;
    if (tr && ref.symptom) richText(why, bySym[ref.symptom].sentence);
    else if (tr && ref.target) {
      /* what the target drives on this figure, then on the other one: the brain view does not claim the body's symptoms.
         "Here: relieves a and b; can cause c. In the body: can cause d." The box holds four lines, so the sentence is set in
         the first form that fits, most names first: every name, then three names and how many more, then how many. This
         figure's symptoms are counted before the other figure's (they are traced on it, so a count loses little) */
      var mine = Object.keys(symEls);
      var drives = function (ids, form, shown) {
        var by = function (pol) { return ids.map(function (id) { return bySym[id]; }).filter(function (x) { return x.polarity === pol; }).map(function (x) { return x.label.toLowerCase(); }); };
        var rel = by('relieve'), cau = by('cause');
        if (form === 'count' && shown) {
          return rel.length && cau.length ? 'relieves ' + rel.length + ' of the symptoms shown and can cause ' + cau.length
            : rel.length ? 'relieves ' + rel.length + ' of the symptoms shown' : cau.length ? 'can cause ' + cau.length + ' of the symptoms shown' : '';
        }
        var name = function (a) { return form === 'all' ? list(a) : form === 'three' ? names3(a) : a.length + (a.length === 1 ? ' symptom' : ' symptoms'); };
        return [rel.length ? 'relieves ' + name(rel) : '', cau.length ? 'can cause ' + name(cau) : ''].filter(Boolean).join('; ');
      };
      var detail = M.traceFor(DRUG, ref, { dose: S.dose, t: S.t }).detail;
      var hereIds = tr.symptoms.filter(function (id) { return mine.indexOf(id) >= 0; }), thereIds = tr.symptoms.filter(function (id) { return mine.indexOf(id) < 0; });
      var forms = [['all', 'all'], ['three', 'all'], ['all', 'three'], ['three', 'three'], ['count', 'all'], ['count', 'three'], ['all', 'count'], ['three', 'count'], ['count', 'count']];
      for (var fi = 0; fi < forms.length; fi++) {
        var here = drives(hereIds, forms[fi][0], true), there = drives(thereIds, forms[fi][1], false);
        richText(why, detail +
          (here ? ' Here: ' + here + '.' : there ? ' Nothing it drives shows here.' : ' Nothing it drives is showing yet.') +
          (there ? ' In the ' + (S.view === 'mind' ? 'body' : 'brain') + ': ' + there + '.' : ''));
        if (why.scrollHeight <= why.clientHeight + 1) break;
      }
    }
    else if (gone && S.dose > 0) richText(why, gone);
    else {
      /* at rest it says what the drug is doing here, what it relieves first */
      var mine = Object.keys(symEls), shown = snap.symptoms.filter(function (s) { return mine.indexOf(s.id) >= 0 && visible(s); });
      var nr = shown.filter(function (s) { return s.polarity === 'relieve'; }).length, nc = shown.length - nr;
      var sym = function (k) { return k + (k === 1 ? ' symptom' : ' symptoms'); };
      var tally = nr && nc ? 'Here it relieves <b>' + sym(nr) + '</b> and can cause ' + nc + '.' : nr ? 'Here it relieves <b>' + sym(nr) + '</b>.' : nc ? 'Here it can cause ' + sym(nc) + '.' : '';
      richText(why, S.dose === 0 ? 'No dose: nothing is bound. The first step, ' + DOSE_START + ' mg, is the lowest starting dose.'
        : shown.length ? tally + ' Point at a symptom or a petal to see why.' : 'Nothing has changed yet at this dose and time. Move the time along.');
    }
  }

  /* hover and focus trace; a click holds the trace until the next click or Escape */
  function wireTrace(node, ref) {
    node.addEventListener('mouseenter', function () { hover = ref; render(); });
    node.addEventListener('mouseleave', function () { hover = null; render(); });
    node.addEventListener('focus', function () { hover = ref; render(); });
    node.addEventListener('blur', function () { hover = null; render(); });
    node.addEventListener('click', function (e) {
      e.stopPropagation();
      held = held && (held.symptom || held.target) === (ref.symptom || ref.target) ? null : ref;
      render();
      say(held ? 'Held: ' + (ref.symptom ? symEls[ref.symptom].label : M.labelOf(ref.target)) + '. Escape releases it.' : 'Released.');
    });
  }
  function release() { if (held) { held = null; render(); say('Released.'); } }
  /* a click elsewhere releases a held trace, except on the rails and the tools */
  document.addEventListener('click', function (e) { if (!e.target.closest('.inputs, .tools')) release(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') release(); });

  /* =================================================================== the tools */
  function setView(v) {
    if (S.view === v) return;
    S.view = v; held = null; hover = null; lastOn = null; gone = '';
    $('#v-mind').setAttribute('aria-pressed', String(v === 'mind'));
    $('#v-body').setAttribute('aria-pressed', String(v === 'body'));
    $('#lede-fig').textContent = v === 'mind' ? 'the brain' : 'the body';
    mountFigure(); layout();
    if (!reduce) { var fb = $('#figbox'); fb.classList.remove('enter'); void fb.offsetWidth; fb.classList.add('enter'); }
  }
  $('#v-mind').addEventListener('click', function () { setView('mind'); });
  $('#v-body').addEventListener('click', function () { setView('body'); });
  $('#names').addEventListener('click', function (e) {
    e.stopPropagation();
    S.names = !S.names;
    e.currentTarget.setAttribute('aria-pressed', String(S.names));
    render();
  });

  /* =================================================================== start */
  buildRose(); buildKey(); buildInputs(); mountFigure();
  $('#dose').value = String(S.dose);
  $('#time').value = String(M.sliderOf(S.t));
  /* each readout is as wide as its widest value, measured in the loaded font, so the rails beside them never move */
  function sizeReadouts() {
    [['#dose-n', null, ['0', '25', '300', '800', '888']],
     ['#time-n', '#time-u', [['1', 'hour in'], ['23', 'hours in'], ['6', 'days in'], ['8', 'weeks in'], ['1', 'week in'], ['88', 'hours in']]]].forEach(function (c) {
      var n = $(c[0]), u = c[1] && $(c[1]), ro = n.parentNode, keep = [n.textContent, u && u.textContent], w = 0;
      ro.style.width = '';
      c[2].forEach(function (v) {
        if (u) { n.textContent = v[0]; u.textContent = v[1]; } else n.textContent = v;
        w = Math.max(w, ro.scrollWidth);
      });
      n.textContent = keep[0]; if (u) u.textContent = keep[1];
      ro.style.width = Math.ceil(w + 2) + 'px';
    });
  }
  function relayout() { sizeReadouts(); layout(); }
  var rq = 0;
  /* the callout search takes 0.2 to 0.4 s, so a resize waits until the window has stopped moving */
  window.addEventListener('resize', function () { clearTimeout(rq); rq = setTimeout(relayout, 180); });
  STACK.addEventListener('change', relayout);
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(relayout);
  relayout();
  window.BenchV5 = { S: S, render: render, layout: layout, placed: function () { return placed; } };
})();
