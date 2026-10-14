/* The bench, v5: reading order. Inputs on top (dose, then time), the rose on the left, the figure on the right with
   one callout per region, joined to it by a leader.

   Arithmetic: ../model.js (window.BenchModel). Drug knowledge: ../data/quetiapine.js (window.BENCH). Figures:
   ../figures/*.js (window.BenchFigures). View metadata (walls, lit inks, region fills): ../final/bench-meta.js.

   Callout placement (layout). Each callout's box is measured with every symptom shown, so it never moves when the dose
   or time changes; positions are found once per screen size (on load and after a resize settles). The figure is rasterised
   into an occupancy grid (its silhouette and solid bodies) and the circuit routes into a second grid. Each box goes in the
   free cell that gives it the cheapest leader:
     cost   length, plus 1.5 x any sideways offset, plus 300 per circuit route crossed, plus 400 for passing within 16 px of
            another region's node; a leader may never cross another leader or run through another box
     sides  SIDES names the side of each region its box may sit on, in order of preference (prefrontal to the front,
            striatum and hypothalamus up, accumbens and amygdala down; body organs to the right)
     bends  ELBOW names the regions whose leader rises from the region and turns across to its box (the hypothalamus)
   Placement is greedy, so five orders are tried and the cheapest kept. The figure is drawn as large as the free space
   allows: every scale from full size down to 50% is tried, a smaller figure costing 2.5 px of leader per px of width given
   up. Three passes: strict sides with bends; any side (own sides preferred) with bends; anything. Every desktop size
   from 1280 x 720 to 2560 x 1440 is laid out by the first pass. */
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
  function sizeRose() {
    var box = $('#rosebox'), w = box.clientWidth, h = box.clientHeight;
    /* the labels reach past the ring by about a label's width: keep 64 px of side room */
    var s = Math.max(200, Math.min(w - 112, h));
    var x = (w - s) / 2, y = Math.max(0, (h - s) / 2);
    $('#roselayer').classList.toggle('small', s < 330);
    [$('#rose'), $('#roselayer')].forEach(function (n) {
      n.style.left = x + 'px'; n.style.top = y + 'px'; n.style.width = s + 'px'; n.style.height = s + 'px';
    });
  }
  function paintRose(e) {
    TARGETS.forEach(function (t, i) {
      var p = petals[t.id];
      if (!p) return;
      var s = SLOTS[i];
      p.setAttribute('d', e[i] > M.K.paintFloor ? wedge(s.center - s.half * 0.86, s.center + s.half * 0.86, R0 + M.petalFraction(DRUG, t.id, e[i]) * (RMAX - R0)) : '');
      labels[t.id].hidden = !(e[i] > 0) && !(tween && tween.to[i] > 0);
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
  function buildKey() {
    var k = $('#key'); clear(k);
    M.roseKeyItems(DRUG).forEach(function (it) {
      var s = el('span', 'it', k);
      el('i', 'sw', s).style.setProperty('--c', ACT[it.key]);
      el('span', '', s, cap(it.verb));
    });
    /* the shapes are drawn as they look when the effect is fully there; the third shows one still building */
    [[CIRCLE, 'relieves', 1], [DIAMOND, 'can cause', 1], [CIRCLE, 'building', 0.45]].forEach(function (pr, i) {
      var s = el('span', 'it', k), v = svgEl('svg', { viewBox: '-10 -10 20 20', 'aria-hidden': 'true' }, s);
      var cp = svgEl('clipPath', { id: 'kc' + i }, svgEl('defs', {}, v));
      svgEl('path', { d: pr[0] }, cp);
      svgEl('rect', { class: 'kf', x: -10, y: f1(10 - 20 * pr[2]), width: 20, height: f1(20 * pr[2]), 'clip-path': 'url(#kc' + i + ')' }, v);
      svgEl('path', { d: pr[0] }, v);
      el('span', '', s, cap(pr[1]));
    });
    el('span', 'len', k, 'Rings are binding strength (pKi): a longer petal binds more tightly.');
  }

  /* =================================================================== the inputs */
  /* the dose rail runs from 0 (nothing taken) to the model's maximum, in the model's steps, so its first stop after 0 is the
     drug's lowest starting dose (the lowest dose at which any target is engaged: 25 mg for quetiapine). The model's own
     range (25 to 800) is the v3 bench's and stays as it is for final/; this page keeps its own fraction */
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
    $('#dose').addEventListener('input', function (e) { S.dose = +e.target.value; render(); });
    $('#time').addEventListener('input', function (e) { S.t = M.hoursOfSlider(+e.target.value); render(); });
  }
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

  /* one callout per region: its name (shown on request, or while traced), then its symptoms */
  function buildCallouts() {
    var host = $('#callouts'); clear(host);
    $$('.fig-num', $('#figbox')).forEach(function (n) { n.remove(); });
    cos = {}; symEls = {};
    groups.forEach(function (g, gi) {
      var co = el('div', 'co off', host);
      co.dataset.g = g.id;
      var name = el('p', 'co-name', co);
      el('span', 'n', name, String(gi + 1));
      name.appendChild(document.createTextNode(cap(g.label)));
      var list = el('div', 'co-list', co);
      g.items.forEach(function (s) {
        var row = el('div', 'sym', list);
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
        symEls[s.id] = { row: row, btn: b };
      });
      var num = el('span', 'fig-num', $('#figbox'), String(gi + 1));
      num.dataset.g = g.id;
      cos[g.id] = { el: co, name: name, num: num, items: g.items };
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
  /* the regions whose leader bends (always): it rises from the region and turns across to its callout. The hypothalamus sits under the
     striatum's leader, so a straight leader to a box above it is rarely free; a bent one keeps it off the circuits */
  var ELBOW = { mind: ['hyp'] };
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
      c.classList.add('measure');
      c.style.left = '0px'; c.style.top = '0px'; c.style.width = ''; c.style.height = '';
      out[id] = { w: Math.ceil(c.offsetWidth) + 2, h: Math.ceil(c.offsetHeight) };
      c.classList.remove('measure');
    });
    return out;
  }
  /* the cost of a leader path (a list of points), or null when it may not be drawn: it may not cross another leader or run
     through another box, and it pays for its length, for each circuit route it crosses and for passing another region's node */
  function scorePath(pts, id, r, anchors, rects, leaders, rg) {
    var cost = 0, j, i;
    for (i = 1; i < pts.length; i++) {
      var p = pts[i - 1], q = pts[i], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      cost += len + 300 * crossings(rg, p, q);
      for (j = 0; j < rects.length; j++) if (segHitsRect(p, q, rects[j], 8)) return null;
      for (j = 0; j < leaders.length; j++) for (var m = 1; m < leaders[j].length; m++) if (segX(p, q, leaders[j][m - 1], leaders[j][m])) return null;
      for (var g in anchors) {
        if (g === id) continue;
        var c = anchors[g], t = len ? Math.max(0, Math.min(1, ((c[0] - p[0]) * (q[0] - p[0]) + (c[1] - p[1]) * (q[1] - p[1])) / (len * len))) : 0;
        if (Math.hypot(p[0] + t * (q[0] - p[0]) - c[0], p[1] + t * (q[1] - p[1]) - c[1]) < 16) cost += 400;
      }
    }
    if (cost - 0 < 20) return null;
    /* an earlier leader may not run through this box */
    for (j = 0; j < leaders.length; j++) for (m = 1; m < leaders[j].length; m++) if (segHitsRect(leaders[j][m - 1], leaders[j][m], r, 8)) return null;
    return cost;
  }
  /* greedy placement depends on who chooses first, so several orders are tried and the cheapest kept */
  function solve(W, H, box, k, fx, fy, strict, bend) {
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
    var best = null;
    orders.forEach(function (ord) {
      var r = place1(W, H, box, k, fx, fy, strict, bend, o, rg, anchors, ord);
      if (r && (!best || r.total < best.total)) best = r;
    });
    return best;
  }
  function place1(W, H, box, k, fx, fy, strict, bend, o, rg, anchors, order) {
    var res = {}, leaders = [], rects = [], total = 0, sides = SIDES[S.view] || {};
    var elbow = {}; (ELBOW[S.view] || []).forEach(function (id) { elbow[id] = true; });
    var creditH = 28, STEP = 8;
    for (var n = 0; n < order.length; n++) {
      var id = order[n], b = box[id], a = anchors[id], best = null;
      for (var y = 0; y + b.h <= H - creditH; y += STEP) {
        for (var x = 0; x + b.w <= W; x += STEP) {
          if (busy(o, x, y, b.w, b.h)) continue;
          var r = { x: x, y: y, w: b.w, h: b.h }, bad = false;
          for (var j = 0; j < rects.length && !bad; j++) if (rectsHit(r, rects[j], 24)) bad = true;
          if (bad) continue;
          /* each box can be reached by a straight leader, and (for the regions in ELBOW) by a bent one that rises from the
             region and turns across to the box's side */
          var paths = [];
          var at = attach(r, a);
          /* strict: only the region's own sides; otherwise another side is allowed but costs 240 px */
          var rank = sides[id] ? sides[id].indexOf(at.side) : 0;
          if (!(elbow[id] && bend) && (rank >= 0 || !strict)) {
            /* a straight leader that runs up, down or across reads fastest: an offset costs more than length */
            var off = at.side === 'top' || at.side === 'bottom' ? Math.abs(at.x - a[0]) : Math.abs(at.y - a[1]);
            paths.push({ pts: [a, [at.x, at.y]], at: at, extra: 1.5 * off + (rank >= 0 ? 60 * rank : 240) + (at.side === 'left' || at.side === 'right' ? 24 : 0) });
          }
          if (elbow[id]) {
            /* the turn is as low on the box's side as it can be while still rising at least 32 px from the region */
            var ey = Math.min(r.y + r.h - 20, a[1] - 32), right = r.x > a[0], ex = right ? r.x : r.x + r.w;
            if (ey >= r.y + 16 && (right ? r.x - a[0] : a[0] - r.x - r.w) > 24)
              paths.push({ pts: [a, [a[0], ey], [ex, ey]], at: { x: ex, y: ey, side: right ? 'left' : 'right', elbow: true }, extra: 40 });
          }
          paths.forEach(function (P) {
            var c = scorePath(P.pts, id, r, anchors, rects, leaders, rg);
            if (c == null) return;
            c += P.extra;
            if (!best || c < best.cost) best = { r: r, at: P.at, pts: P.pts, cost: c };
          });
        }
      }
      if (!best) return null;
      res[id] = best; rects.push(best.r); leaders.push(best.pts); total += best.cost;
    }
    return { res: res, anchors: anchors, total: total, k: k, fx: fx, fy: fy };
  }

  function layout() {
    var stage = $('#stage'), fb = $('#figbox'), F = FIGS[figKey()];
    var ar = VB[2] / VB[3];
    if (STACK.matches) {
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
      clear($('#leaders'));
      return;
    }
    fb.style.margin = '';
    var W = stage.clientWidth, H = stage.clientHeight, box = measure();
    var kMax = Math.min(W / VB[2], (H - 28) / VB[3]), sol = null;
    /* every scale from full size down to 60% is tried; a smaller figure costs 2.5 px of leader for each px of width it gives up */
    var bestScore = Infinity;
    /* first with every box on its region's own side; then any side, the bent leaders still bent; then anything */
    for (var pass = 0; pass < 3 && !sol; pass++)
    for (var f = 1; f >= 0.5; f -= 0.04) {
      var k = kMax * f, wf2 = VB[2] * k, hf = VB[3] * k;
      /* the figure sits centred across the stage, at the middle, top or bottom */
      var tries = [[(W - wf2) / 2, (H - 28 - hf) / 2], [(W - wf2) / 2, 0], [(W - wf2) / 2, H - 28 - hf]];
      var bestT = null;
      tries.forEach(function (t) { var s = solve(W, H, box, k, t[0], t[1], pass === 0, pass < 2); if (s && (!bestT || s.total < bestT.total)) bestT = s; });
      if (bestT) {
        var score = bestT.total + 2.5 * (kMax - k) * VB[2];
        if (score < bestScore) { bestScore = score; sol = bestT; sol.pass = pass; }
      }
    }
    if (!sol) { clear($('#leaders')); placed = {}; return; }
    var k2 = sol.k;
    $('#stage').dataset.pass = String(sol.pass);   /* which pass found the layout: 0 strict, 1 bent leaders kept, 2 anything (for checks) */
    fb.style.left = sol.fx + 'px'; fb.style.top = sol.fy + 'px';
    fb.style.width = (VB[2] * k2) + 'px'; fb.style.height = (VB[3] * k2) + 'px';
    var lsvg = $('#leaders'); clear(lsvg);
    placed = {};
    Object.keys(sol.res).forEach(function (id) {
      var r = sol.res[id].r, at = sol.res[id].at, a = sol.anchors[id], c = cos[id].el;
      c.style.left = r.x + 'px'; c.style.top = r.y + 'px'; c.style.width = r.w + 'px'; c.style.height = r.h + 'px';
      /* the symptoms sit on the side the leader arrives from; the name sits on the far side */
      var fromBelow = at.side === 'bottom' || at.elbow || ((at.side === 'left' || at.side === 'right') && a[1] > r.y + r.h / 2);
      c.classList.toggle('below', fromBelow);
      c.classList.toggle('rt', at.side === 'right');
      /* the leader stops 8 px short of the box */
      var pts = sol.res[id].pts.map(function (p) { return p.slice(); }), n = pts.length, u = pts[n - 2], v = pts[n - 1];
      var dl = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1;
      pts[n - 1] = [v[0] - (v[0] - u[0]) / dl * 8, v[1] - (v[1] - u[1]) / dl * 8];
      var line = svgEl('polyline', { class: 'ld', points: pts.map(function (p) { return f1(p[0]) + ',' + f1(p[1]); }).join(' ') }, lsvg);
      var dot = svgEl('circle', { class: 'dot', cx: f1(a[0]), cy: f1(a[1]), r: 3 }, lsvg);
      placed[id] = { line: line, dot: dot, at: at, a: a, r: r };
    });
    render();
  }

  /* =================================================================== render */
  function visible(s) { return s.phase === 'arriving' || s.phase === 'present'; }
  function traceSets(snap) {
    var ref = held || hover;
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
        if (dose.length && S.dose === 0) parts.push('<b>' + list(dose.map(function (s) { return s.label; })) + '</b>: no dose, so nothing is bound.');
        else if (dose.length) parts.push('<b>' + list(dose.map(function (s) { return s.label; })) + '</b>: ' + S.dose + ' mg does not reach ' + list([].concat.apply([], dose.map(function (s) { return s.via; })).filter(function (v, i, a) { return a.indexOf(v) === i; }).map(M.labelOf)) + '.');
        if (time.length) parts.push('<b>' + list(time.map(function (s) { return s.label; })) + '</b>: not yet, usually from ' + list(time.map(function (s) { return M.fmtSpan(s.on[0]); })) + '.');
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
      e.btn.setAttribute('aria-label', M.plain(s.sentence));
      /* an effect that has just begun shows a sliver of fill, so it never reads as an empty outline */
      var f = on ? Math.max(0.3, Math.min(1, s.built)) : 0, r = e.btn.querySelector('.f');
      r.setAttribute('y', f1(11 - 22 * f)); r.setAttribute('height', f1(22 * f));
    });

    /* regions: a callout shows when it holds a symptom that is happening; its name shows on request or while traced */
    var meta = figMeta();
    groups.forEach(function (g) {
      var c = cos[g.id], live = g.items.filter(function (s) { return visible(bySym[s.id]); });
      var shown = live.length > 0, traced = !!tr && tr.anchors.indexOf(g.id) >= 0;
      var key = shown ? (traced && tr.key ? tr.key : bySym[live[0].id].colourKey) : null;
      c.el.classList.toggle('off', !shown && !S.names);
      c.el.classList.toggle('unnamed', !S.names && !traced);
      c.el.classList.toggle('traced', traced);
      c.num.classList.toggle('off', !shown);
      var p = placed[g.id];
      if (p) {
        p.line.classList.toggle('on', shown || S.names);
        p.line.classList.toggle('quiet', !shown);
        p.line.classList.toggle('traced', traced);
        p.dot.classList.toggle('on', shown || S.names);
      }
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
    });

    /* why: the traced sentence, or what to do */
    var why = $('#why');
    if (tr && (held || hover).symptom) richText(why, bySym[(held || hover).symptom].sentence);
    else if (tr && (held || hover).target) {
      var names = function (pol) { return tr.symptoms.map(function (id) { return bySym[id]; }).filter(function (x) { return x.polarity === pol; }).map(function (x) { return x.label.toLowerCase(); }); };
      var rel = names('relieve'), cau = names('cause'), more = [];
      if (rel.length) more.push('relieves ' + list(rel));
      if (cau.length) more.push('can cause ' + list(cau));
      richText(why, M.traceFor(DRUG, held || hover, { dose: S.dose, t: S.t }).detail + (more.length ? ' Here it ' + more.join(' and ') + '.' : ' Nothing it drives is showing yet.'));
    }
    else if (gone && S.dose > 0) richText(why, gone);
    else {
      var n = snap.symptoms.filter(visible).length;
      richText(why, S.dose === 0 ? 'No dose: nothing is bound. The first step, ' + DOSE_START + ' mg, is the lowest starting dose.'
        : n ? 'Point at a symptom or a petal to see <b>why</b> it changes.' : 'Nothing has changed yet at this dose and time. Move the time along.');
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
      $('#say').textContent = held ? $('#why').textContent : '';
    });
  }
  document.addEventListener('click', function () { if (held) { held = null; render(); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && held) { held = null; render(); } });

  /* =================================================================== the tools */
  function setView(v) {
    if (S.view === v) return;
    S.view = v; held = null; hover = null; lastOn = null; gone = '';
    $('#v-mind').setAttribute('aria-pressed', String(v === 'mind'));
    $('#v-body').setAttribute('aria-pressed', String(v === 'body'));
    mountFigure(); render(); layout();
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
  render();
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
  function relayout() { sizeReadouts(); sizeRose(); layout(); }
  var rq = 0;
  /* the callout search takes 0.2 to 0.4 s, so a resize waits until the window has stopped moving */
  window.addEventListener('resize', function () { clearTimeout(rq); rq = setTimeout(relayout, 180); });
  STACK.addEventListener('change', relayout);
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(relayout);
  relayout();
  window.BenchV5 = { S: S, render: render, layout: layout, placed: function () { return placed; } };
})();
