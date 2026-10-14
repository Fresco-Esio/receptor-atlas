/* The Plate, final: the medication bench's view.
   All arithmetic comes from bench-v4/model.js (window.BenchModel); drug knowledge from bench-v4/data/quetiapine.js
   (window.BENCH); figures from bench-v4/figures/*.js (window.BenchFigures); view metadata from bench-meta.js
   (window.BenchMeta). This file draws, wires events and keeps the tween. It owns no drug knowledge and no
   per-figure ids: those are in bench-meta.js and in the figure files. */
(function () {
  'use strict';

  var M = window.BenchModel, D = window.BENCH, FIGS = window.BenchFigures, META = window.BenchMeta || { figures: {}, numeralPx: 20, figureLit: {}, organAnchor: {}, sourceLabel: {}, ground: {}, sourceLabels: 'short' };
  /* the drug: ?drug=<id>, else the page's data-drug, else quetiapine. Its anchor ids are documented in bench-meta.js */
  var DRUG = (function () {
    var id = '';
    try { id = new URLSearchParams(location.search).get('drug') || ''; } catch (e) { id = ''; }
    return (id && D.drugs[id] ? id : '') || (document.body.getAttribute('data-drug') || 'quetiapine');
  })();
  /* the figure each view mounts: the Gray's Anatomy plates (figures/brain-grays.js and figures/body-grays.js) */
  var FIG_KEYS = { mind: 'brainGrays', body: 'bodyGrays' };
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var root = document.getElementById('bench');
  var htmlRoot = document.documentElement;
  /* the walls the page can show, and the wall each drug class takes (bench-meta.js ground) */
  var GROUNDS = (META.ground && META.ground.grounds) || ['atrium'];
  var CLASS_GROUND = (META.ground && META.ground.byClass) || {};
  /* one breakpoint for the stacked (phone and tablet) layout, in CSS (bench.css) and here: below 1280 px the page stacks. The
     three columns are the desktop layout the brief fixes at 1280 x 720 and up; between 1100 and 1279 they collide (audit at 1100) */
  var STACK_PX = 1280;
  function stacked() { return window.innerWidth < STACK_PX; }
  /* the band of the figure's name slots and short-screen numerals (bench-meta.js sourceLabel, figures.brainGrays.short):
     'short' on a screen 780 px high or less, or under 1400 px wide (the figure is then at its smallest); 'wide' from 1600 px; 'mid' between. Null when the page stacks: the figure then
     has another scale, so no slot is drawn and the detail line carries the name */
  function bandOf() {
    if (stacked()) return null;
    if (window.innerHeight <= 780 || window.innerWidth < 1400) return 'short';
    return window.innerWidth >= 1600 ? 'wide' : 'mid';
  }

  /* ---------- small helpers ---------- */
  function $(s) { return document.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function svgEl(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function htmlEl(tag, cls, parent, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  /* the held sentence and the detail line: sentences carry a bold label, <b>...</b>, and are built as nodes (no innerHTML) */
  function setDetail(markup) {
    var host = $('#detail'); clear(host);
    /* the sentence sits in one block, so the band can hang it from its bottom line (bench.css .detail) */
    var line = htmlEl('span', 'detail-line', host);
    var bold = false;
    String(markup || '').split(/(<b>|<\/b>)/).forEach(function (p) {
      if (p === '<b>') bold = true;
      else if (p === '</b>') bold = false;
      else if (p && bold) htmlEl('b', '', line, p);
      else if (p) line.appendChild(document.createTextNode(p));
    });
  }
  function f1(n) { return (Math.round(n * 10) / 10).toString(); }
  function f2(n) { return (Math.round(n * 100) / 100).toString(); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
  function zeros(n) { var a = []; for (var i = 0; i < n; i++) a.push(0); return a; }

  /* ---------- state ---------- */
  var S = { dose: M.K.doseDefault, t: M.K.timeDefaultH, pin: null, view: 'mind' };
  function state() { return { dose: S.dose, t: S.t, pin: S.pin }; }
  var drug = M.drugOf(DRUG);
  var TARGETS = D.targets;
  var NT = TARGETS.length;
  var ACT = { an: 'var(--act-an)', pa: 'var(--act-pa)', ri: 'var(--act-ri)', ag: 'var(--act-ag)' };
  var SLOTS = M.roseSlots(DRUG);
  /* the ink of a lit part in the figure: its action colour, or the neutral ink META.figureLit gives it (blocks is neutral in
     the figure, so red stays with the petals, the key marks and the circuit nodes). part: tint, line or organ. */
  function figInk(key, part) {
    var f = META.figureLit && META.figureLit[key];
    return f && f[part] ? f[part] : (ACT[key] || 'var(--brass)');
  }

  /* ---------- the ground: the drug's class picks its Archive room (bench-meta.js ground.byClass). ?ground=<room> (or the same
     in the hash) overrides it for review. ---------- */
  function resolveGround() {
    var g = '';
    try { g = new URLSearchParams(location.search).get('ground') || ''; } catch (e) { g = ''; }
    if (!g) {
      var h = (location.hash || '').replace(/^#/, '');
      var m = /ground=([a-z]+)/.exec(h) || /^([a-z]+)$/.exec(h);
      g = m ? m[1] : '';
    }
    var room = GROUNDS.indexOf(g) >= 0 ? g : (CLASS_GROUND[drug.class] || CLASS_GROUND.other || GROUNDS[0]);
    htmlRoot.setAttribute('data-ground', room);
    return room;
  }
  /* ---------- the source labels: 'short' (always shown) or 'hover' (shown when traced or held). ?srclabels=<mode> overrides ---------- */
  var SRC_LABELS = (function () {
    var q = '';
    try { q = new URLSearchParams(location.search).get('srclabels') || ''; } catch (e) { q = ''; }
    if (q === 'hover' || q === 'short') return q;
    return META.sourceLabels === 'hover' ? 'hover' : 'short';
  })();

  /* ---------- the rose's geometry (viewBox units; the rose scales with its box) ---------- */
  var CC = 150, R0 = 20, RMAX = 140, LABEL_R = 160;
  /* the viewBox: 36 units of label margin round the ring (was 60). The ring's top sits RING_TOP of the box below its top edge. */
  var ROSE_VB = [-26, -26, 352, 352], RING_TOP = (CC - RMAX - (-26)) / 352;
  function ringR(p) { return R0 + M.ringR(p) * (RMAX - R0); }
  function place(el, x, y) { el.style.left = ((x - ROSE_VB[0]) / ROSE_VB[2] * 100) + '%'; el.style.top = ((y - ROSE_VB[1]) / ROSE_VB[3] * 100) + '%'; }
  function pt(a, r) { return [CC + r * Math.cos(a), CC + r * Math.sin(a)]; }
  function pts(p) { return f1(p[0]) + ' ' + f1(p[1]); }
  function wedge(a0, a1, r) {
    var A = pt(a0, R0), B = pt(a0, r), C = pt(a1, r), E = pt(a1, R0), big = (a1 - a0) > Math.PI ? 1 : 0;
    return 'M' + pts(A) + ' L' + pts(B) + ' A' + f1(r) + ' ' + f1(r) + ' 0 ' + big + ' 1 ' + pts(C)
      + ' L' + pts(E) + ' A' + f1(R0) + ' ' + f1(R0) + ' 0 ' + big + ' 0 ' + pts(A) + ' Z';
  }

  var rose = $('#rose');
  var petalEls = {}, ghostEls = {}, labelEls = {}, dotEls = {};
  var liveE = zeros(NT);

  /* the ring numbers sit on the radial that is furthest from every spoke, so no number is struck through by one */
  function tickAngle(edges) {
    var best = -Math.PI / 2, bestD = -1;
    for (var a = -0.62 * Math.PI; a <= -0.38 * Math.PI; a += 0.005) {
      var d = Infinity;
      edges.forEach(function (e) { var x = Math.abs(a - e) % (2 * Math.PI); d = Math.min(d, Math.min(x, 2 * Math.PI - x)); });
      if (d > bestD) { bestD = d; best = a; }
    }
    return best;
  }

  /* the rose is built once per drug: rings, the spokes of the engaged receptors, petals, ghosts, labels */
  function buildRose() {
    rose.setAttribute('viewBox', ROSE_VB.join(' '));
    clear(rose);
    var gRings = svgEl('g', {}, rose);
    [5, 6, 7, 8, 9, 9.8].forEach(function (p) {
      svgEl('circle', { class: 'ring' + (p === 5 || p === 9.8 ? ' outer' : ''), cx: CC, cy: CC, r: f1(ringR(p)) }, gRings);
    });
    /* a spoke for every one of the 16 slots (spec 4): the instrument is the same for every drug */
    var roleSlots = SLOTS;
    var spokes = svgEl('g', {}, rose);
    roleSlots.forEach(function (s) {
      var edge = s.center + s.half, a = pt(edge, R0), b = pt(edge, RMAX);
      svgEl('line', { class: 'spoke', x1: f1(a[0]), y1: f1(a[1]), x2: f1(b[0]), y2: f1(b[1]) }, spokes);
    });
    /* ring numbers (HTML, so they keep the text floor) sit in the gap furthest from every spoke */
    var layer = $('#roselayer'); clear(layer);
    var th = tickAngle(roleSlots.map(function (s) { return s.center + s.half; }));
    [[6, '6'], [7, '7'], [8, '8'], [9, '9']].forEach(function (pair) {
      var r = ringR(pair[0]) + 9, t = htmlEl('span', 'ring-tick', layer, pair[1]);
      t.dataset.p = pair[1];
      place(t, CC + r * Math.cos(th), CC + r * Math.sin(th));
    });
    /* the unit is written once, above the outer ring (pKi is the scale of every ring number) */
    var uA = -1.1, uR = RMAX + 17;   /* up and right of the outer ring: clear of the leader corridor above the rose (round 6) */
    place(htmlEl('span', 'ring-unit', layer, 'pKi'), CC + uR * Math.cos(uA), CC + uR * Math.sin(uA));
    var gPetals = svgEl('g', {}, rose);
    var gGhosts = svgEl('g', {}, rose);   /* drawn after the petals, so the compare ghosts sit on top */
    petalEls = {}; ghostEls = {};
    TARGETS.forEach(function (t) {
      var role = drug.role[t.id];
      if (!role) return;
      petalEls[t.id] = svgEl('path', { class: 'petal', fill: ACT[role.act], 'data-t': t.id }, gPetals);
      ghostEls[t.id] = svgEl('path', { class: 'ghost', 'data-t': t.id }, gGhosts);
    });
  }

  /* one label per target, placed once. Only an engaged target shows its label (data-on); an unengaged slot is absence. */
  function buildLabels() {
    var layer = $('#roselayer');
    labelEls = {}; dotEls = {};
    TARGETS.forEach(function (t, i) {
      var slot = SLOTS[i], cx = Math.cos(slot.center), sy = Math.sin(slot.center);
      var cls = Math.abs(cx) < 0.3 ? 'a-middle' : (cx > 0 ? 'a-start' : 'a-end');
      var b = htmlEl('span', 'lbl ' + cls, layer, t.label);
      b.dataset.t = t.id;
      b.dataset.on = '0';
      b.setAttribute('role', 'button');
      b.tabIndex = -1;
      b.setAttribute('aria-pressed', 'false');
      var dsc = htmlEl('span', '', layer, M.plain(M.describeTarget(DRUG, t.id)));
      dsc.hidden = true;   /* referenced by aria-describedby only; hidden elements still describe */
      dsc.id = 'desc-' + t.id;
      b.setAttribute('aria-describedby', dsc.id);
      place(b, CC + LABEL_R * cx, CC + LABEL_R * sy);
      labelEls[t.id] = b;
      var d = htmlEl('span', 'rose-dot', layer);
      d.dataset.t = t.id;
      place(d, CC + (RMAX + 7) * cx, CC + (RMAX + 7) * sy);
      dotEls[t.id] = d;
    });
  }

  /* the legend: one line, the rose key and the shape code together */
  var CIRCLE = 'M-7 0 A7 7 0 1 0 7 0 A7 7 0 1 0 -7 0 Z';
  var DIAMOND = 'M0 -8 L8 0 L0 8 L-8 0 Z';
  function buildLegend() {
    var host = $('#rosekey');
    clear(host);
    htmlEl('span', 'len', host, 'Petal length is binding strength');
    M.roseKeyItems(DRUG).forEach(function (item) {
      var sw = htmlEl('span', 'sw', host);
      sw.style.setProperty('--c', ACT[item.key]);
      htmlEl('i', '', sw);
      htmlEl('span', '', sw, item.verb);
    });
    [[CIRCLE, 'relieves'], [DIAMOND, 'can cause']].forEach(function (pair) {
      var sp = htmlEl('span', 'shape', host);
      var sv = svgEl('svg', { viewBox: '-10 -10 20 20', 'aria-hidden': 'true', focusable: 'false' }, null);
      svgEl('path', { d: pair[0] }, sv);
      sp.appendChild(sv);
      htmlEl('span', '', sp, pair[1]);
    });
    htmlEl('span', 'len', host, 'The fill rises as the effect builds');
  }

  /* petals: live (tweened) and ghosts (the pinned dose, drawn on top, never tweened) */
  function paintRose(e) {
    var pinOn = S.pin != null;
    TARGETS.forEach(function (t, i) {
      var slot = SLOTS[i], pe = petalEls[t.id], ge = ghostEls[t.id];
      if (pe) {
        if (e[i] > 0.004) {
          var frac = M.petalFraction(DRUG, t.id, e[i]);
          pe.setAttribute('d', wedge(slot.center - slot.half * 0.86, slot.center + slot.half * 0.86, R0 + frac * (RMAX - R0)));
        } else {
          pe.setAttribute('d', '');
        }
      }
      if (ge) {
        var g2 = pinOn ? M.engagementAt(DRUG, t.id, S.pin) : 0;
        if (g2 > 0) {
          var f2v = M.petalFraction(DRUG, t.id, g2);
          ge.setAttribute('d', wedge(slot.center - slot.half * 0.86, slot.center + slot.half * 0.86, R0 + f2v * (RMAX - R0)));
        } else {
          ge.setAttribute('d', '');
        }
      }
    });
  }

  /* ---------- the figure: mind (brain) or body; numbered groups; circuits; nodes ---------- */
  /* the body's anchors, in the drug's bodyOrder (data), then any other organ in organs order */
  function bodyIds() {
    var ids = (drug.bodyOrder || []).slice();
    drug.organs.forEach(function (o) { if (ids.indexOf(o.id) < 0) ids.push(o.id); });
    return ids;
  }
  function organLabel(id) {
    var o = drug.organs.filter(function (x) { return x.id === id; })[0];
    return o ? o.label : id;
  }
  var circEls = {}, nodeEls = {}, srcEls = {}, numEls = [], srcLabelEls = [], groupDefs = [], VB = null;
  var grpEls = [], rowEls = {};

  function figKey() { return FIG_KEYS[S.view]; }
  function figDef() { return FIGS[figKey()]; }
  function figMeta() { return META.figures[figKey()] || { routes: {}, fill: {}, dir: {} }; }
  function groupsFor(view) {
    var items = view === 'mind' ? drug.mind : drug.body;
    var order = view === 'mind' ? drug.regions.map(function (r) { return { id: r.id, label: r.label }; })
      : bodyIds().map(function (id) { return { id: id, label: organLabel(id) }; });
    /* a symptom whose region is not in the list still gets a group (labelled by its id), so no row drops out silently */
    items.forEach(function (s) {
      if (!order.some(function (g) { return g.id === s.region; })) order.push({ id: s.region, label: s.region });
    });
    return order.filter(function (g) { return items.some(function (s) { return s.region === g.id; }); });
  }

  /* the figure's view: its own bounds (the drawn group, with its anchors and a margin), so it fills its column */
  function fitViewBox(svg, F) {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    var g = svg.querySelector('g');
    /* a zone that overshoots the outline (the PFC tint is clipped to the silhouette in the figure) is left out of the bounds */
    var zones = Array.prototype.slice.call(svg.querySelectorAll('.zone'));
    zones.forEach(function (z) { z.style.display = 'none'; });
    try { var b = g && g.getBBox(); if (b && b.width > 0) { x0 = b.x; y0 = b.y; x1 = b.x + b.width; y1 = b.y + b.height; } } catch (e) { /* not rendered */ }
    zones.forEach(function (z) { z.style.display = ''; });
    if (!isFinite(x0)) return F.viewBox.slice();
    Object.keys(F.anchors).forEach(function (k) {
      var a = F.anchors[k];
      x0 = Math.min(x0, a[0]); y0 = Math.min(y0, a[1]); x1 = Math.max(x1, a[0]); y1 = Math.max(y1, a[1]);
    });
    /* no pad: the outline's left and top edges are the figure's grid lines (the crown on the top line, the frontal pole on L) */
    return [x0, y0, (x1 - x0), (y1 - y0)].map(function (v) { return Math.round(v * 10) / 10; });
  }

  /* the credit: the short form below 1600 px (one line at 16 px in the figure column, bench-meta.js creditShort); the artist's name is one unbreakable unit */
  function creditText(meta, F) {
    var c = (bandOf() !== 'wide' && meta.creditShort) || F.credit || '';
    return c.replace(/H. V. Carter/g, 'H. V. Carter');
  }
  function mountFigure() {
    var svg = $('#figsvg'), F = figDef(), meta = figMeta();
    clear(svg);
    var title = svgEl('title', { id: 'figtitle' }, svg);
    title.textContent = meta.title || '';
    svg.insertAdjacentHTML('beforeend', F.markup);
    VB = fitViewBox(svg, F);
    svg.setAttribute('viewBox', VB.join(' '));
    var box = $('#figbox');
    root.setAttribute('data-view', S.view);
    box.style.marginLeft = S.view === 'mind' ? '0' : 'auto';
    box.style.marginRight = 'auto';
    circEls = {}; nodeEls = {}; srcEls = {};
    numEls = [];
    $$('#numlayer .num, #numlayer .src-lbl').forEach(function (n) { n.parentNode.removeChild(n); });
    srcLabelEls = [];
    groupDefs = groupsFor(S.view);
    if (S.view === 'mind') {
      var routes = Object.assign({}, meta.routes || {}, F.routes || {});
      var circ = svgEl('g', { class: 'circuits' }, svg);
      drug.regions.forEach(function (r) {
        var key = r.source + '-' + r.id, d = routes[key];
        var g = svgEl('g', { class: 'circ', 'data-r': r.id }, circ);
        if (d) {
          svgEl('path', { class: 'circ-base', d: d }, g);
          svgEl('path', { class: 'circ-lit', d: d }, g);
        }
        circEls[r.id] = { g: g };
      });
      var nodes = svgEl('g', { class: 'nodes' }, svg);
      var seenSrc = {};
      drug.regions.forEach(function (r) {
        var a = F.anchors[r.source];
        if (a && !seenSrc[r.source]) {
          seenSrc[r.source] = true;
          srcEls[r.source] = svgEl('circle', { class: 'node src', cx: a[0], cy: a[1], r: 4 }, nodes);
        }
      });
      drug.regions.forEach(function (r) {
        var a = F.anchors[r.id];
        if (a) nodeEls[r.id] = svgEl('circle', { class: 'node', cx: a[0], cy: a[1], r: 6 }, nodes);
      });
    } else {
      var onodes = svgEl('g', { class: 'nodes' }, svg);
      bodyIds().forEach(function (id) {
        var a = F.anchors[id];
        if (a) nodeEls[id] = svgEl('circle', { class: 'node', cx: a[0], cy: a[1], r: 12 }, onodes);
      });
    }
    groupDefs.forEach(function (g, i) {
      var n = htmlEl('span', 'num', $('#numlayer'), String(i + 1));
      n.dataset.g = g.id;
      numEls.push(n);
    });
    /* each source nucleus is named on the figure (spec 5): short labels stay in full ink; in 'hover' mode a label shows
       only while its region is traced or held (applyTrace). Lit or not, it is never faded */
    if (S.view === 'mind') {
      var seenSrc2 = {};
      drug.regions.forEach(function (r) {
        if (!r.source || seenSrc2[r.source] || !D.sources[r.source]) return;
        seenSrc2[r.source] = true;
        var L = htmlEl('span', 'src-lbl', $('#numlayer'), D.sources[r.source].short || D.sources[r.source].label);
        L.dataset.src = r.source;
        srcLabelEls.push(L);
      });
    }
    $('#figlabel').textContent = meta.caption || '';
    $('#figbox').style.setProperty('--vb-ar', f2(VB[2] / VB[3]));
  }

  /* each numeral sits at a fixed radial offset from its node (no leaders) */
  function placeNumerals() {
    var F = figDef(), meta = figMeta(), phone = window.innerWidth < 600;
    /* on a phone the figure is much smaller, so its numerals sit closer to their nodes (a 20 px offset would collide);
       a figure may give a numeral its own radius, and on a phone its own direction (bench-meta.js) */
    var base = META.numeralPx, pm = phone && meta.phone ? meta.phone : null;
    /* a short desktop screen (720 px high, 1280 wide) draws the body figure smaller: its numerals take the directions that clear the organ outlines there (bench-meta.js figures.*.short) */
    var sh = !phone && meta.short && (S.view === 'mind' ? bandOf() === 'short' : window.innerHeight <= 780) ? meta.short : null;
    var vx = VB[0], vy = VB[1], vw = VB[2], vh = VB[3], cx = vx + vw / 2, cy = vy + vh / 2;
    var pxPerUnit = (($('#figbox').clientWidth) || 1) / vw;
    numEls.forEach(function (n) {
      var g = n.dataset.g, a = F.anchors[g];
      if (!a) return;
      var px = (a[0] - vx) / vw * 100, py = (a[1] - vy) / vh * 100;
      var deg = pm && pm.dir[g] != null ? pm.dir[g]
        : sh && sh.dir[g] != null ? sh.dir[g]
        : meta.dir && meta.dir[g] != null ? meta.dir[g] : Math.atan2(a[1] - cy, a[0] - cx) * 180 / Math.PI;
      var radius = pm && pm.radius[g] != null ? pm.radius[g]
        : sh && sh.radius && sh.radius[g] != null ? sh.radius[g]
        : meta.radiusUnits && meta.radiusUnits[g] != null ? meta.radiusUnits[g] * pxPerUnit
        : meta.radius && meta.radius[g] != null ? meta.radius[g] : base;
      var rad = deg * Math.PI / 180, dx = Math.cos(rad) * radius, dy = Math.sin(rad) * radius;
      n.style.left = 'calc(' + f2(px) + '% + ' + f1(dx) + 'px)';
      n.style.top = 'calc(' + f2(py) + '% + ' + f1(dy) + 'px)';
    });
    placeSourceLabels();
  }
  /* a source label sits at its own slot in this band (bench-meta.js sourceLabel), to the right or left of the slot. A nucleus with
     no slot in the band has data-slot 0 and is never drawn: its name is in the detail line (applyTrace) */
  function placeSourceLabels() {
    var vx = VB[0], vy = VB[1], vw = VB[2], vh = VB[3];
    var band = bandOf(), table = band && META.sourceLabel ? META.sourceLabel[band] : null;
    srcLabelEls.forEach(function (L) {
      var s = table && table[L.dataset.src];
      L.dataset.slot = s ? '1' : '0';
      if (!s) return;
      L.style.left = f2((s.at[0] - vx) / vw * 100) + '%';
      L.style.top = f2((s.at[1] - vy) / vh * 100) + '%';
      L.classList.toggle('left', s.side === 'left');
    });
  }

  /* the colour a trace gives the lit circuits: the traced row's or target's action, so a traced circuit does not keep the colour of
     another symptom in its region (round 6). Off a trace, each region keeps its own. */
  function traceKey(snap) {
    var ref = held || hover;
    if (!ref) return null;
    if (ref.symptom) { var s = snap.symptoms.filter(function (x) { return x.id === ref.symptom; })[0]; return s && s.colourKey ? s.colourKey : null; }
    if (ref.target) { var r = drug.role[ref.target]; return r && r.act ? r.act : null; }
    return null;
  }
  /* lights the brain or body from the anatomy rules in model.js */
  function renderFigure(snap) {
    var byId = {}, meta = figMeta(), tk = traceKey(snap);
    snap.anchors.forEach(function (a) { byId[a.id] = a; });
    if (S.view === 'mind') {
      drug.regions.forEach(function (r) {
        var a = byId[r.id], ck = tk || a.colourKey, col = ck ? ACT[ck] : 'var(--brass)';
        var line = ck ? figInk(ck, 'line') : col, tint = ck ? figInk(ck, 'tint') : col;
        var c = circEls[r.id];
        if (c) { c.g.classList.toggle('lit', !!a.lit); c.g.style.setProperty('--c', line); }
        /* the circuit's end node is neutral bone when lit (round 5): the warm marks are the petals and the key marks only */
        var nd = nodeEls[r.id];
        if (nd) { nd.classList.toggle('lit', !!a.lit); nd.style.setProperty('--c', 'var(--bone)'); }
        /* a source nucleus is not the circuit's lit endpoint: it stays a hollow outline in any state (bench.css), so the action
           colour is spent on the region node, the petals and the key marks only */
        var src = srcEls[r.source];
        if (src) src.classList.toggle('lit', !!a.lit);
        var fillId = meta.fill && meta.fill[r.id], fillEl = fillId ? document.getElementById(fillId) : null;
        if (fillEl && fillEl.classList.contains('projected')) {
          /* a projected nucleus (striatum, accumbens, amygdala) is a 1 px ring in its lit colour when lit, a dashed ring when not:
             no flat fill, so the figure keeps its line grammar */
          fillEl.style.setProperty('fill', 'none');
          fillEl.style.setProperty('stroke', a.lit ? tint : 'var(--fig-fine, currentColor)');
          fillEl.style.setProperty('stroke-dasharray', a.lit ? 'none' : '3 3');
        } else if (fillEl) {
          /* the figure's own fill is set back explicitly: removing the inline fill would fall back to black */
          fillEl.style.setProperty('fill', a.lit ? 'color-mix(in oklch, ' + tint + ' ' + (r.id === 'pfc' ? 'var(--fig-tint-pfc)' : 'var(--fig-tint, 34%)') + ', transparent)' : 'var(--fig-fill, none)');
          /* the prefrontal zone is the largest region: a light tint plus a 1 px edge in its line colour, so its posterior edge reads as a line */
          if (r.id === 'pfc') {
            fillEl.style.setProperty('stroke', a.lit ? (ck ? figInk(ck, 'line') : 'var(--bone-dim)') : 'none');
            fillEl.style.setProperty('stroke-width', '1px');
          }
        }
      });
    } else {
      bodyIds().forEach(function (id) {
        var a = byId[id], col = a && a.colourKey ? ACT[a.colourKey] : 'var(--brass)';
        var ink = a && a.colourKey ? figInk(a.colourKey, 'organ') : col;
        var nd = nodeEls[id];
        if (nd) { nd.classList.toggle('lit', !!(a && a.lit)); nd.style.setProperty('--c', 'var(--bone)'); }
        var fillId = meta.fill && meta.fill[id], g = fillId ? document.getElementById(fillId) : null;
        if (g) {
          /* a lit organ takes its ink on its outline and a tint on its closed outlines (see body-grays.js) */
          g.style.setProperty('--fig-organ-fill', a && a.lit ? 'color-mix(in oklch, ' + ink + ' 20%, transparent)' : 'transparent');
          g.style.setProperty('--fig-organ-line', a && a.lit ? ink : 'var(--fig-fine, currentColor)');
        }
      });
    }
  }

  /* ---------- the symptom key: built once per view; states are updated per render ---------- */
  function groupLabel(id) {
    var g = groupDefs.filter(function (x) { return x.id === id; })[0];
    return g ? g.label : id;
  }
  function makeMark(parent, s, kind) {
    var id = 'cp-' + s.id + '-' + kind;
    var span = htmlEl('span', 'mk mk-' + kind + ' absent', parent);
    var svg = svgEl('svg', { viewBox: '-10 -10 20 20', 'aria-hidden': 'true', focusable: 'false' }, span);
    var defs = svgEl('defs', {}, svg);
    var cp = svgEl('clipPath', { id: id }, defs);
    var shape = s.adv ? DIAMOND : CIRCLE;
    svgEl('path', { d: shape }, cp);
    svgEl('path', { class: 'mk-o', d: shape }, svg);
    svgEl('rect', { class: 'mk-f', x: -10, y: 10, width: 20, height: 0, 'clip-path': 'url(#' + id + ')' }, svg);
    return span;
  }
  function setMark(span, mk, colour) {
    span.classList.toggle('absent', !!mk.absent);
    span.classList.toggle('live', !!mk.live);
    span.classList.toggle('pending', !mk.absent && !mk.live);
    span.style.setProperty('--c', colour);
    var b = Math.max(0, Math.min(1, mk.fill || 0));
    var rect = span.querySelector('.mk-f');
    rect.setAttribute('y', f1(10 - 20 * b));
    rect.setAttribute('height', f1(20 * b));
  }

  function buildKey() {
    var host = $('#groups');
    clear(host);
    rowEls = {}; grpEls = [];
    var items = S.view === 'mind' ? drug.mind : drug.body;
    groupDefs = groupsFor(S.view);
    groupDefs.forEach(function (gd, gi) {
      var its = items.filter(function (s) { return s.region === gd.id; });
      var g = htmlEl('section', 'grp', host);
      g.dataset.g = gd.id;
      var inner = htmlEl('div', 'grp-in', g);
      var head = htmlEl('header', 'grp-head', inner);
      var gnum = htmlEl('span', 'grp-n', head, String(gi + 1));
      htmlEl('h2', 'grp-name', head, cap(gd.label));
      var reg = drug.regions.filter(function (r) { return r.id === gd.id; })[0];
      if (reg && reg.source) htmlEl('span', 'grp-src', head, 'from ' + D.sources[reg.source].label);
      var list = htmlEl('ul', 'rows', inner);
      its.forEach(function (s) {
        var li = htmlEl('li', 'rw', list);
        li.dataset.s = s.id;
        li.dataset.state = 'pending';
        var b = htmlEl('button', 'row', li);
        b.type = 'button';
        b.dataset.s = s.id;
        b.setAttribute('aria-pressed', 'false');
        var mp = makeMark(b, s, 'pin'), mn = makeMark(b, s, 'now');
        mp.classList.add('mk-pin');
        mn.classList.add('mk-now');
        var nmw = htmlEl('span', 'nmw', b);
        htmlEl('span', 'nm', nmw, s.label);
        htmlEl('span', 'tg', nmw, s.via.map(function (id) { return M.labelOf(id); }).join(' · '));
        rowEls[s.id] = { rw: li, el: b, pin: mp, now: mn, sym: s };
      });
      grpEls.push({ g: g, id: gd.id, items: its, num: gnum });
    });
  }

  function renderKey(snap) {
    var byId = {};
    snap.symptoms.forEach(function (s) { byId[s.id] = s; });
    snap.symptoms.forEach(function (s) {
      var R = rowEls[s.id];
      if (!R) return;
      R.rw.dataset.state = s.state;
      R.el.classList.toggle('live', s.state === 'arriving' || s.state === 'present');
      R.el.setAttribute('aria-label', M.plain(s.sentence));
      R.el.tabIndex = s.state === 'gone' ? -1 : 0;
      var col = ACT[s.colourKey] || 'var(--brass)';
      R.el.style.setProperty('--c', col);
      setMark(R.pin, s.mark.pin, col);
      setMark(R.now, s.mark.now, col);
    });
    var k = 0, shown = {};
    grpEls.forEach(function (G) {
      var visible = G.items.some(function (s) { return byId[s.id] && byId[s.id].state !== 'gone'; });
      if (visible) G.g.removeAttribute('data-empty'); else G.g.setAttribute('data-empty', '');
      if (visible) { k++; shown[G.id] = k; }
      G.num.textContent = visible ? String(k) : '';
    });
    numEls.forEach(function (n) {
      var v = shown[n.dataset.g];
      n.textContent = v ? String(v) : '';
      n.style.display = v ? '' : 'none';
    });
  }

  /* ---------- the time track and the dose rail: the drawn ends are the grid lines ---------- */
  var trackSvg, areaEl, curveEl, markerEls = [];
  var TRACK_W = 1000, TRACK_BASE = 92, TRACK_K = 80;
  function buildTrack() {
    trackSvg = $('#track');
    clear(trackSvg);
    areaEl = svgEl('path', { class: 'area' }, trackSvg);
    curveEl = svgEl('path', { class: 'curve' }, trackSvg);
    markerEls = [];
    M.pkMarkers(DRUG).forEach(function () {
      markerEls.push(svgEl('line', { class: 'marker', x1: 0, x2: 0, y1: 0, y2: TRACK_BASE }, trackSvg));
    });
    var pk = $('#pk');
    clear(pk);
    M.pkMarkers(DRUG).forEach(function (m) {
      var s = htmlEl('span', '', pk, m.text);
      s.style.setProperty('--x', String(m.x));
      s.dataset.id = m.id;
    });
    fillTicks($('#time-ticks'), M.timeTicks());
    /* on a phone the middle tick ('1 week') would touch '8 weeks', so it hides below 600 px (bench.css) */
    $$('#time-ticks span').forEach(function (s) { if (s.textContent === '1 week') s.classList.add('t-mid'); });
    var railT = $('#trackbox .rail-t');
    $$('#trackbox .rail-t .dia').forEach(function (d) { d.parentNode.removeChild(d); });
    M.timeTicks().forEach(function (pair) { htmlEl('span', 'dia', railT).style.setProperty('--f', String(pair[0])); });
    fillTicks($('#dose-ticks'), M.doseTicks());
  }
  function fillTicks(host, list) {
    clear(host);
    list.forEach(function (pair, i) {
      var s = htmlEl('span', i === 0 ? 't-first' : (i === list.length - 1 ? 't-last' : ''), host, pair[1]);
      s.style.setProperty('--f', String(pair[0]));
    });
  }
  function renderTrack(snap) {
    var pts2 = snap.sparkline;
    var d = '', area = '';
    pts2.forEach(function (p, i) {
      var X = p.x * TRACK_W, Y = TRACK_BASE - p.y * TRACK_K;
      d += (i ? 'L' : 'M') + f1(X) + ' ' + f1(Y);
    });
    if (pts2.length > 1) {
      var first = pts2[0].x * TRACK_W, last = pts2[pts2.length - 1].x * TRACK_W;
      area = d + ' L' + f1(last) + ' ' + TRACK_BASE + ' L' + f1(first) + ' ' + TRACK_BASE + ' Z';
    }
    curveEl.setAttribute('d', pts2.length > 1 ? d : (pts2.length === 1 ? 'M' + f1(pts2[0].x * TRACK_W) + ' ' + f1(TRACK_BASE - pts2[0].y * TRACK_K) + ' h40' : ''));
    areaEl.setAttribute('d', area);
    snap.markers.forEach(function (m, i) {
      var X = f1(m.x * TRACK_W);
      markerEls[i].setAttribute('x1', X); markerEls[i].setAttribute('x2', X);
    });
  }

  /* ---------- readouts: the time readout follows its thumb ---------- */
  function updateReadouts(snap) {
    $('#dose-n').textContent = String(snap.dose);
    var dose = $('#dose');
    dose.value = String(snap.dose);
    dose.setAttribute('aria-valuetext', snap.doseValueText);
    $('#dose-rail').style.setProperty('--f', String(snap.doseFraction));
    $('#pintick').hidden = !snap.comparing;
    if (snap.comparing) $('#pintick').style.setProperty('--f', String(snap.pinFraction));

    $('#time-n').textContent = String(snap.timeReadout.value);
    $('#time-u').textContent = snap.timeReadout.label;
    var time = $('#time');
    time.value = String(snap.timeSlider);
    time.setAttribute('aria-valuetext', snap.timeValueText);
    $('#trackbox .rail-t').style.setProperty('--f', String(snap.timeSlider / M.K.sliderSteps));

    /* the label names the state (spec 11): "Compare with another dose", or "Clear 300 mg" while a dose is pinned.
       aria-pressed carries the same state for assistive technology, so the accessible name includes the visible text */
    var pin = $('#pin');
    pin.textContent = snap.pinLabel;
    pin.setAttribute('aria-pressed', snap.comparing ? 'true' : 'false');
    $('#kh-pin').textContent = snap.comparing ? String(snap.pin) : '';
    $('#kh-now').textContent = snap.comparing ? String(snap.dose) : '';
    $('#kh-pin-lbl').hidden = !snap.comparing;
    $('#kh-now-lbl').hidden = !snap.comparing;
    $('#kh-unit').textContent = snap.comparing ? snap.compareUnit : '';
  }

  /* the rose labels: engaged or absent, focusable only when bright enough (model.labelInteractiveMin) */
  function updateLabels(snap) {
    snap.targets.forEach(function (st) {
      var L = labelEls[st.id];
      if (!L) return;
      /* a target only the pinned dose reaches is named too, in a pinned style (dashed underline), so every dashed ghost
         petal in a comparison has its name (spec 4). It is not interactive: this dose does not engage it */
      var pinOnly = !st.engaged && !!(st.ghost && st.ghost.drawn);
      L.dataset.on = st.engaged || pinOnly ? '1' : '0';
      L.dataset.pin = pinOnly ? '1' : '0';
      L.tabIndex = st.labelInteractive ? 0 : -1;
      if (pinOnly) { L.removeAttribute('role'); L.removeAttribute('aria-pressed'); } else L.setAttribute('role', 'button');
    });
  }

  /* ---------- tracing: hover and focus trace; click, Enter or Space holds; Escape or empty click releases ---------- */
  var hover = null, held = null;
  function refOf(node) {
    var n = node && node.nodeType === 1 ? node : (node && node.parentElement);
    if (!n || !n.closest) return null;
    var row = n.closest('.row');
    if (row) return row.closest('.rw').dataset.state === 'gone' ? null : { symptom: row.dataset.s };
    var lbl = n.closest('.lbl');
    if (lbl) return lbl.dataset.on === '1' && lbl.dataset.pin !== '1' ? { target: lbl.dataset.t } : null;
    var pet = n.closest('path.petal');
    if (pet && pet.dataset.t) return { target: pet.dataset.t };
    return null;
  }
  function sameRef(a, b) { return !!a && !!b && (a.symptom || null) === (b.symptom || null) && (a.target || null) === (b.target || null); }

  /* a one-line note in the detail slot when a render released a hold (cleared by the next trace or release) */
  var notice = '';
  function applyTrace() {
    renderFigure(M.snapshot(DRUG, state()));
    var ref = held || hover;
    var tr = ref ? M.traceFor(DRUG, ref, state()) : null;
    if (ref) notice = '';
    /* a trace never fades text (owner ruling, spec 19): names, group heads, rose labels and numerals keep full ink.
       What the trace leaves out goes hollow instead: a petal is an empty brass outline, and a lit circuit, node, region
       or organ loses its colour and keeps its outline. The traced item's own marks show as they are. */
    Object.keys(rowEls).forEach(function (id) {
      var R = rowEls[id], isHeld = !!held && held.symptom === id;
      var inTrace = !!tr && tr.symptoms.indexOf(id) >= 0;
      R.el.classList.toggle('in', inTrace);
      /* a row the trace leaves out keeps its name in full ink and takes an outline mark (spec 10): its fill goes, its shape stays */
      R.el.classList.toggle('out', !!tr && !inTrace);
      R.el.classList.toggle('held', isHeld);
      R.el.setAttribute('aria-pressed', isHeld ? 'true' : 'false');
    });
    TARGETS.forEach(function (t) {
      var L = labelEls[t.id], isHeld = !!held && held.target === t.id;
      if (L) {
        L.classList.toggle('held', isHeld);
        if (L.dataset.pin !== '1') L.setAttribute('aria-pressed', isHeld ? 'true' : 'false');
      }
      var pe = petalEls[t.id];
      if (pe) pe.classList.toggle('hollow', !!tr && tr.targets.indexOf(t.id) < 0);
      if (dotEls[t.id]) dotEls[t.id].classList.toggle('on', isHeld);
    });
    var fillIds = figMeta().fill || {};
    Object.keys(circEls).forEach(function (rid) {
      var off = !!tr && tr.anchors.indexOf(rid) < 0;
      circEls[rid].g.classList.toggle('hollow', off);
      if (nodeEls[rid]) nodeEls[rid].classList.toggle('hollow', off);
      var fe = fillIds[rid] && S.view === 'mind' ? document.getElementById(fillIds[rid]) : null;
      if (fe) fe.classList.toggle('hollow', off);
    });
    if (S.view === 'mind') {
      drug.regions.forEach(function (r) {
        var src = srcEls[r.source];
        if (src) src.classList.toggle('hollow', !!tr && tr.anchors.indexOf(r.id) < 0);
      });
      /* source labels: a name needs a slot in this band (data-slot). 'short' keeps it shown; 'hover' shows it only while its
         region is traced or held. Shown by display (the hidden attribute), never by fading, so the text keeps full ink (spec 19) */
      srcLabelEls.forEach(function (L) {
        var shown = L.dataset.slot === '1' && (SRC_LABELS !== 'hover' || (!!tr && drug.regions.some(function (r) {
          return r.source === L.dataset.src && tr.anchors.indexOf(r.id) >= 0;
        })));
        L.hidden = !shown;
      });
    }
    if (S.view === 'body') {
      bodyIds().forEach(function (id) { if (nodeEls[id]) nodeEls[id].classList.toggle('hollow', !!tr && tr.anchors.indexOf(id) < 0); });
      /* an organ with no group of its own lights with its anchor (bench-meta.js organAnchor); the body outline stays */
      $$('#figsvg [data-organ]').forEach(function (og) {
        var o = og.getAttribute('data-organ');
        if (o === 'body') return;
        var anchor = (META.organAnchor && META.organAnchor[o]) || o;
        og.classList.toggle('hollow', !!tr && tr.anchors.indexOf(anchor) < 0);
      });
    }
    var detail = tr ? tr.detail : notice, srcPart = '';
    if (tr && tr.symptoms.length) {
      var here = (S.view === 'mind' ? drug.mind : drug.body).map(function (x) { return x.id; });
      if (!tr.symptoms.some(function (id) { return here.indexOf(id) >= 0; })) detail += ' Its effect shows in ' + (S.view === 'mind' ? 'Body' : 'Mind') + '.';
    }
    /* a traced region's nucleus is named in the detail line (short form) whenever its name is not drawn on the figure: in
       'hover' mode the name may be off the figure's slot, and in any mode a band with no slot for it has no drawn name */
    if (tr && S.view === 'mind') {
      var names = [];
      drug.regions.forEach(function (r) {
        if (tr.anchors.indexOf(r.id) < 0 || !r.source || !D.sources[r.source]) return;
        var L = srcLabelEls.filter(function (x) { return x.dataset.src === r.source; })[0];
        if (L && !L.hidden) return;
        var sh = D.sources[r.source].short || r.source;
        if (names.indexOf(sh) < 0) names.push(sh);
      });
      if (names.length) srcPart = ' Source: ' + names.join(', ') + '.';
    }
    setDetail(detail + srcPart);
    if (srcPart && detailLines() > 2) setDetail(detail);
    var offView = !!held && !!held.symptom && !(S.view === 'mind' ? drug.mind : drug.body).some(function (x) { return x.id === held.symptom; });
    var offTag = $('#offtag');
    if (offTag) { offTag.hidden = !offView; offTag.textContent = offView ? 'Held in ' + (S.view === 'mind' ? 'Body' : 'Mind') : ''; }
  }

  /* the held sentence's lines (its line box height), for the wrap check above */
  function detailLines() {
    var l = document.querySelector('#detail .detail-line');
    if (!l) return 0;
    var lh = parseFloat(getComputedStyle(l).lineHeight) || 1;
    return Math.round(l.getBoundingClientRect().height / lh);
  }
  function hold(r) { held = r; applyTrace(); }
  function release() { held = null; hover = null; notice = ''; applyTrace(); }

  /* ---------- the one render: readouts, labels, figure, key, track, trace ---------- */
  function render() {
    var snap = M.snapshot(DRUG, state());
    /* a release note lasts one render: it is set below only by the render that releases a hold, so a later change
       (the dose back to where the hold holds, a time change) clears it */
    notice = '';
    updateReadouts(snap);
    updateLabels(snap);
    paintRose(liveE);
    renderFigure(snap);
    renderKey(snap);
    renderTrack(snap);
    /* a held target the dose no longer reaches, or a held symptom that has gone, is released, and the detail line says why */
    if (held) {
      var ok = held.target
        ? snap.targets.some(function (t) { return t.id === held.target && t.engaged; })
        : snap.symptoms.some(function (s) { return s.id === held.symptom && s.state !== 'gone'; });
      if (!ok) {
        if (held.target) notice = 'Released: this dose does not reach ' + M.labelOf(held.target) + '.';
        else {
          var gone = snap.symptoms.filter(function (s) { return s.id === held.symptom; })[0];
          notice = 'Released: ' + (gone ? gone.label : held.symptom) + ' is no longer active at this dose and time.';
        }
        held = null;
      }
    }
    applyTrace();
    return snap;
  }

  /* ---------- the rose's tween: 420 ms cubic ease-out, from wherever the petals are now ---------- */
  var tweenToken = 0;
  function tweenRose(goal, dur) {
    var token = ++tweenToken;
    var from = liveE.slice();
    if (reduce || !dur) { liveE = goal.slice(); paintRose(liveE); return; }
    var t0 = null;
    function step(now) {
      if (token !== tweenToken) return;
      if (t0 === null) t0 = now;
      var k = Math.min(1, (now - t0) / dur), e = M.ease3(k);
      liveE = from.map(function (f, i) { return f + (goal[i] - f) * e; });
      paintRose(liveE);
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
    setTimeout(function () {
      if (token === tweenToken) { liveE = goal.slice(); paintRose(liveE); }
    }, dur + 200);
  }
  function goalNow() { return M.snapshot(DRUG, state()).targets.map(function (t) { return t.e; }); }

  /* ---------- sizes and the declared grid ---------- */
  function sizeRose() {
    var rb = $('#rosebox'), icol = $('#icol'), dose = $('#dosebox');
    var s;
    if (stacked()) {
      /* on a phone the outer labels reach 8 px past the rose (5-HT1A, H1): the rose is the column less the 16 px gutter on each side,
         so every label stays inside the page's gutter (measured at 375 px: the label edges sit at 16 px and 359 px) */
      s = Math.min(340, icol.clientWidth - 40);
      rb.style.marginTop = '0px';
    } else {
      /* the rose takes the column's height above the dose block (6 px between them): at 1280 x 720 that is about 239 px, so all four
         ring numerals stay on the rose (the small-rose rule below hides 6 and 8 under 232 px) */
      var h = icol.clientHeight - parseFloat(getComputedStyle(icol).paddingBottom) - dose.offsetHeight - 6;
      /* the outer labels (5-HT1A, NET, D2) reach about 24 px past the rose's box on each side: the box is the column less that, so a label
         never runs into the key's numerals in the gap (at 1440 it read as "5-HT1A3") */
      s = Math.max(200, Math.min(icol.clientWidth - 2 * 24, h));
      rb.style.marginTop = (-RING_TOP * Math.floor(s)).toFixed(1) + 'px';   /* the ring's top lands on the top line */
    }
    rb.style.width = Math.floor(s) + 'px';
    rb.style.height = Math.floor(s) + 'px';
    /* below 232 px the 16 px ring numbers 6 and 8 would touch their neighbours: they are hidden (round 6, short screens; see bench.css) */
    $('#roselayer').classList.toggle('small-rose', !stacked() && s < 232);
  }
  function sizeFigure() {
    var box = $('#figbox'), col = $('#fcol'), cap2 = $('#figcap');
    var ar = VB[2] / VB[3];
    if (stacked()) {
      box.style.width = '100%';
      box.style.height = (box.clientWidth / ar) + 'px';
      return;
    }
    var availH = col.clientHeight - cap2.offsetHeight - 14;
    /* the height is the binding limit (a tall body figure would otherwise overflow its column at the 200 px floor) */
    var w = Math.max(40, Math.min(col.clientWidth, availH * ar));
    box.style.width = Math.floor(w) + 'px';
    box.style.height = Math.floor(w / ar) + 'px';
  }
  /* the grid lines this page declares: x = L (figure and time track), I (instrument), K (key), R (right edge);
     y = the plate's content top and bottom (the lines its three columns share; the plate's padding is outside them).
     Published on <body data-grid-x data-grid-y> and window.BENCH_GRID. */
  function declareGrid() {
    var cs = getComputedStyle(root), rb = root.getBoundingClientRect();
    var L = rb.left + parseFloat(cs.paddingLeft), R = rb.right - parseFloat(cs.paddingRight);
    var f = $('#fcol').getBoundingClientRect(), i = $('#icol').getBoundingClientRect(), k = $('#kcol').getBoundingClientRect();
    var head = $('.head').getBoundingClientRect(), rule = $('.head .rule').getBoundingClientRect();
    var legend = $('#rosekey').getBoundingClientRect();
    var plate = $('.plate').getBoundingClientRect(), pcs = getComputedStyle($('.plate'));
    var rnd = function (v) { return Math.round(v * 10) / 10; };
    var base = $('.base-top').getBoundingClientRect();
    var x = [L, f.right, i.left, i.right, k.left, R].map(rnd);
    /* the time readout hangs from the base line: its top edge is this line (the readout sits in column K, under the plate) */
    var y = [head.top, rule.bottom, legend.top, plate.top, f.top, plate.bottom - parseFloat(pcs.paddingBottom), base.top].map(rnd);
    document.body.setAttribute('data-grid-x', x.join(' '));
    document.body.setAttribute('data-grid-y', y.join(' '));
    window.BENCH_GRID = { x: x, y: y, names: {
      x: ['L figure and track', 'figure column right', 'I instrument', 'instrument column right', 'K key', 'R right edge'],
      y: ['head top', 'head rule', 'legend top', 'plate top', 'top line (figure, rose, key)', 'plate bottom', 'base line (time readout)'] } };
  }
  /* the held sentence sits in the key column under the rows (its markup in index.html); short screens tighten the rows instead */
  function layout() {
    /* the credit is set first: the figure's height is measured against the caption it will have (a longer credit wraps) */
    $('#figcredit').textContent = creditText(figMeta(), figDef());
    sizeRose();
    sizeFigure();
    placeNumerals();
    /* a resize can move a name out of its band's slot: the hidden flags and the detail line are recomputed (round 5, a stale 'Sleep onset' TMN label) */
    applyTrace();
    declareGrid();
  }

  /* ---------- events ---------- */
  /* a Mind or Body switch clears the transient trace but keeps a hold (spec 12): the next render traces the held item again,
     and its detail line says where its effect shows */
  function setView(v) {
    if (S.view === v) return;
    S.view = v;
    hover = null;
    $('#v-mind').setAttribute('aria-pressed', v === 'mind' ? 'true' : 'false');
    $('#v-body').setAttribute('aria-pressed', v === 'body' ? 'true' : 'false');
    mountFigure();
    buildKey();
    layout();
    render();
    tweenRose(goalNow(), 0);
  }

  /* the intro: the figure's strokes draw on in their --draw-order (a Web Animation per stroke, so a replay restarts
     them; CSS restarts on these paths did not). Strokes with pathLength 1 hide with a dash of 1 and an offset of 1. */
  /* the cortex (draw-order 0 and 1) draws over 800 ms; every other stroke draws over 300 ms, from 120 ms, 12 ms apart in its
     draw-order. Returns the time the last stroke lands, plus a short tail: the arrival ends then, so no circuit or numeral
     fades in while a stroke still draws. */
  var INTRO_TAIL_MS = 60;
  function drawFigure() {
    if (reduce) return 0;
    var end = 0;
    $$('#figsvg path[pathLength]').forEach(function (p) {
      var order = parseFloat(p.style.getPropertyValue('--draw-order')) || 0;
      if (!p.animate) return;
      var contour = order <= 1, dur = contour ? 800 : 300, delay = contour ? 0 : 120 + order * 12;
      end = Math.max(end, delay + dur);
      p.animate([
        { strokeDasharray: '1 1', strokeDashoffset: 1 },
        { strokeDasharray: '1 1', strokeDashoffset: 0 }
      ], { duration: dur, delay: delay, easing: 'ease-out', fill: 'backwards' });
    });
    return end + INTRO_TAIL_MS;
  }

  /* the arrival sequence (spec 13) runs on load and on Replay. While it runs, hover, focus and click tracing are ignored
     (spec 10): arriving is true until the timer ends the sequence and removes the intro class */
  var introTimer = null, arriving = false;
  function startIntro(ms) {
    arriving = true;
    clearTimeout(introTimer);
    introTimer = setTimeout(function () { root.classList.remove('intro'); arriving = false; }, ms);
  }
  function replay() {
    held = null; hover = null; notice = '';
    liveE = zeros(NT);
    root.classList.remove('intro');
    void root.offsetWidth;
    root.classList.add('intro');
    startIntro(drawFigure());
    render();
    tweenRose(goalNow(), reduce ? 0 : 900);
  }

  function bind() {
    $('#dose').addEventListener('input', function (ev) {
      S.dose = +ev.target.value;
      tweenRose(goalNow(), M.K.tweenMs);
      render();
    });
    $('#time').addEventListener('input', function (ev) {
      S.t = M.hoursOfSlider(+ev.target.value);
      render();
    });
    /* the time slider: an arrow is one step (a thousandth of the log range); Page keys move a tenth of it */
    $('#time').addEventListener('keydown', function (ev) {
      var step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -100, PageUp: 100 }[ev.key];
      if (!step) return;
      ev.preventDefault();
      var t = $('#time'), v = Math.max(0, Math.min(1000, (+t.value) + step));
      t.value = String(v);
      S.t = M.hoursOfSlider(v);
      render();
    });
    $('#pin').addEventListener('click', function () {
      S.pin = S.pin == null ? S.dose : null;
      render();
    });
    $('#v-mind').addEventListener('click', function () { setView('mind'); });
    $('#v-body').addEventListener('click', function () { setView('body'); });
    $('#replay').addEventListener('click', replay);

    document.addEventListener('pointerover', function (ev) {
      if (held || arriving) return;
      var r = refOf(ev.target);
      if (sameRef(r, hover) || (!r && !hover)) return;
      hover = r;
      applyTrace();
    });
    document.addEventListener('pointerout', function (ev) {
      /* relatedTarget null: the pointer has left the page, so no element takes over the trace */
      if (held || ev.relatedTarget) return;
      if (hover) { hover = null; applyTrace(); }
    });
    document.addEventListener('focusin', function (ev) {
      if (held || arriving) return;
      hover = refOf(ev.target);
      applyTrace();
    });
    document.addEventListener('click', function (ev) {
      if (arriving) return;
      if (ev.target.closest && ev.target.closest('path.petal')) { if (held) release(); return; }
      var r = refOf(ev.target);
      if (r) {
        if (sameRef(held, r)) { release(); return; }
        hold(r);
        return;
      }
      var inControl = ev.target.closest && ev.target.closest('button,input,select,textarea,a');
      if (held && !inControl) release();
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        held = null; hover = null; notice = '';
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        applyTrace();
        return;
      }
      if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.classList && ev.target.classList.contains('lbl')) {
        ev.preventDefault();
        ev.target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      }
    });
    var rt = null;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(layout, 60);
    });
  }

  /* ---------- start ---------- */
  function init() {
    resolveGround();
    var numLayer = $('#numlayer'); if (numLayer) numLayer.setAttribute('aria-hidden', 'true');
    /* the drug's name is data: the title and the page title follow it */
    var h1 = $('#drug');
    if (h1) h1.textContent = drug.name;
    document.title = drug.name + ' bench';
    buildRose();
    buildLabels();
    buildLegend();
    mountFigure();
    buildKey();
    buildTrack();
    layout();
    bind();
    liveE = zeros(NT);
    render();
    tweenRose(goalNow(), reduce ? 0 : 900);
    startIntro(drawFigure());
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layout(); render(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
