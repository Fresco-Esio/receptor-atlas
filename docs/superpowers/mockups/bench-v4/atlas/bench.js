/* bench.js: the Atlas Folio build of the medication bench.
   Behaviour is the model's (bench-v4/model.js); the figures come from bench-v4/figures. This file places
   and paints them. Motion: the arrival sequence (once, and on Replay), the 420 ms rose tween on a dose
   change, and the one-time draw-on of the figures. Nothing loops. Leaders are placed on each state change
   and on resize, never per frame. */
(function () {
  'use strict';

  var M = window.BenchModel, BENCH = window.BENCH, FIG = window.BenchFigures;
  var DRUG = 'quetiapine', D = BENCH.drugs[DRUG];
  var TARGETS = BENCH.targets;
  var NS = 'http://www.w3.org/2000/svg';
  var root = document.documentElement;
  var bench = document.getElementById('bench');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var narrowMQ = window.matchMedia('(max-width: 899px)');
  var TWEEN_MS = 420, INTRO_TWEEN_MS = 900;
  var ACT = { an: 'var(--act-an)', pa: 'var(--act-pa)', ri: 'var(--act-ri)', ag: 'var(--act-ag)' };
  var REGIONS = ['pfc', 'str', 'nac', 'hyp', 'amy'];
  var SOURCES = ['lc', 'sn', 'vta', 'raphe', 'tmn'];
  var SOURCE_REGION = { lc: 'pfc', sn: 'str', vta: 'nac', tmn: 'hyp', raphe: 'amy' };
  var BRAIN_EL = { pfc: 'r-pfc', str: 'r-str', nac: 'r-nac', hyp: 'r-hyp', amy: 'r-amy', lc: 'r-lc', sn: 'r-sn', vta: 'r-vta', raphe: 'r-raphe', tmn: 'r-tmn' };
  var BODY_EL = { head: 'r-head', heart: 'r-heart', gut: 'r-gut' };
  var BODY_ORGANS = ['head', 'heart', 'gut', 'metab'];
  var BODY_SIDE = { head: 'right', heart: 'right', metab: 'left', gut: 'left' };
  var TMN_HYP = 'M280 298 C274 294 262 290 252 288';   /* the tmn source feeds hyp; the figure's own routes do not draw it */

  var S = { dose: M.K.doseDefault, t: M.K.timeDefaultH, pin: null, view: 'mind' };
  var trace = { hover: null, hold: null };
  var introOn = false, timers = [], SNAP = null, layoutRaf = 0;
  var SLOT = {};
  M.roseSlots(DRUG).forEach(function (s) { SLOT[s.id] = s; });

  var ROSE = { svg: document.getElementById('rose'), size: 0, cx: 0, cy: 0, Rin: 0, Rout: 0,
    petal: {}, ghost: {}, label: {}, rings: [], spokes: [], ticks: [], cur: {}, from: {}, goal: {}, t0: 0, dur: TWEEN_MS, raf: 0 };
  var rows = {}, groups = [], sources = [], nodes = {}, leaders = {}, routes = {}, brainEls = {}, bodyEls = {};
  var sourceEl = {};
  var geo = { mind: {}, body: {} };
  var CURVE = { line: null, area: null, base: null, markers: [] };

  /* ---------- small helpers ---------- */
  function $(id) { return document.getElementById(id); }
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
  function f(n) { return (Math.round(n * 10) / 10).toString(); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function later(fn, ms) { timers.push(window.setTimeout(fn, ms)); }
  function clearLater() { timers.forEach(function (t) { window.clearTimeout(t); }); timers = []; }
  function railLeft(frac) { return 'calc(9px + (100% - 18px) * ' + frac + ')'; }
  function regionOf(key) { return SOURCE_REGION[key] || key; }
  function actionOfTarget(id) { return D.role[id] ? ACT[D.role[id].act] : 'var(--bone-dim)'; }

  /* ---------- rose: geometry, petals, ghosts, labels ---------- */
  function ptAt(r, a) { return [ROSE.cx + r * Math.cos(a), ROSE.cy + r * Math.sin(a)]; }
  function radiusOf(frac) { return ROSE.Rin + frac * (ROSE.Rout - ROSE.Rin); }
  /* a petal's tip as a fraction of the scale: the ring for its pKi, scaled by engagement. No floor, so the
     tip sits on its own ring when engagement is full. NET uses the data's ext pKi for length. */
  function tipFrac(id, dose) {
    var e = M.engagementAt(DRUG, id, dose);
    if (!(e > 0.004)) return 0;
    var role = D.role[id];
    return M.ringR(role.ext || D.bind[id]) * e;
  }
  function sectorD(id, frac) {
    if (!(frac > 0)) return '';
    var s = SLOT[id], a0 = s.center - 0.86 * s.half, a1 = s.center + 0.86 * s.half;
    var r1 = radiusOf(frac), r0 = ROSE.Rin * 0.6;
    var p0 = ptAt(r1, a0), p1 = ptAt(r1, a1), q1 = ptAt(r0, a1), q0 = ptAt(r0, a0);
    return 'M' + f(p0[0]) + ' ' + f(p0[1]) + ' A' + f(r1) + ' ' + f(r1) + ' 0 0 1 ' + f(p1[0]) + ' ' + f(p1[1]) +
      ' L' + f(q1[0]) + ' ' + f(q1[1]) + ' A' + f(r0) + ' ' + f(r0) + ' 0 0 0 ' + f(q0[0]) + ' ' + f(q0[1]) + ' Z';
  }
  function buildRose() {
    var svg = ROSE.svg;
    var gSpokes = svgEl('g', { class: 'r-spokes' }, svg);
    var gRings = svgEl('g', { class: 'r-rings' }, svg);
    var gPetals = svgEl('g', { class: 'r-petals' }, svg);
    var gGhosts = svgEl('g', { class: 'r-ghosts' }, svg);
    var gTicks = svgEl('g', { class: 'r-ticks' }, svg);
    ROSE.labelsG = svgEl('g', { class: 'r-labels' }, svg);
    TARGETS.forEach(function (t) {
      var s = SLOT[t.id];
      ROSE.spokes.push({ el: svgEl('line', { class: 'spoke' }, gSpokes), angle: s.center + s.half });
    });
    [5, 6, 7, 8, 9, 9.8].forEach(function (pk) {
      ROSE.rings.push({ pk: pk, el: svgEl('circle', { class: pk === 5 || pk === 9.8 ? 'ring edge' : 'ring' }, gRings) });
    });
    [[6, '6'], [7, '7'], [8, '8'], [9, '9 pKi']].forEach(function (r) {
      var t = svgEl('text', { class: 'ring-tick' }, gTicks);
      t.textContent = r[1];
      ROSE.ticks.push({ pk: r[0], el: t });
    });
    TARGETS.forEach(function (t) {
      var p = svgEl('path', { class: 'petal' }, gPetals);
      p.style.setProperty('--act', actionOfTarget(t.id));
      ROSE.petal[t.id] = p;
      ROSE.ghost[t.id] = svgEl('path', { class: 'ghost' }, gGhosts);
    });
  }
  function layoutRose() {
    var box = $('rose-box');
    var w = box.clientWidth, h = box.clientHeight || w;
    var s = Math.max(160, Math.floor(Math.min(w, h)));
    ROSE.size = s; ROSE.cx = s / 2; ROSE.cy = s / 2;
    var pad = Math.round(Math.max(60, Math.min(78, s * 0.165)));
    ROSE.Rout = s / 2 - pad;
    ROSE.Rin = ROSE.Rout * 0.16;
    ROSE.svg.setAttribute('width', s);
    ROSE.svg.setAttribute('height', s);
    ROSE.svg.setAttribute('viewBox', '0 0 ' + s + ' ' + s);
    ROSE.svg.style.width = s + 'px';
    ROSE.svg.style.height = s + 'px';
    ROSE.rings.forEach(function (r) {
      r.el.setAttribute('cx', f(ROSE.cx)); r.el.setAttribute('cy', f(ROSE.cy));
      r.el.setAttribute('r', f(radiusOf(M.ringR(r.pk))));
    });
    ROSE.spokes.forEach(function (sp) {
      var a = ptAt(ROSE.Rin, sp.angle), b = ptAt(ROSE.Rout, sp.angle);
      sp.el.setAttribute('x1', f(a[0])); sp.el.setAttribute('y1', f(a[1]));
      sp.el.setAttribute('x2', f(b[0])); sp.el.setAttribute('y2', f(b[1]));
    });
    /* the pKi scale is written just right of the 12 o'clock spoke, above each ring: the spokes there are clear */
    ROSE.ticks.forEach(function (t) {
      t.el.setAttribute('data-audit-ignore', 'knock-out');
      t.el.setAttribute('x', f(ROSE.cx + 6));
      t.el.setAttribute('y', f(ROSE.cy - radiusOf(M.ringR(t.pk)) - 5));
      t.el.setAttribute('text-anchor', 'start');
    });
    paintPetals();
    paintGhosts();
  }
  function paintPetals() {
    TARGETS.forEach(function (t) {
      var p = ROSE.petal[t.id];
      if (p) p.setAttribute('d', sectorD(t.id, ROSE.cur[t.id] || 0));
    });
  }
  function paintGhosts() {
    TARGETS.forEach(function (t) {
      var g = ROSE.ghost[t.id];
      if (g) g.setAttribute('d', S.pin != null ? sectorD(t.id, tipFrac(t.id, S.pin)) : '');
    });
  }
  /* a dose change tweens every petal from where it is now to its goal (420 ms, cubic ease-out).
     No promise: a new change restarts from the current values, and the reveal never waits on a tween. */
  function setRoseGoals(animate, dur) {
    var goal = {};
    TARGETS.forEach(function (t) { goal[t.id] = tipFrac(t.id, S.dose); });
    if (!animate || reduce) {
      if (ROSE.raf) window.cancelAnimationFrame(ROSE.raf);
      ROSE.raf = 0;
      ROSE.cur = goal;
      paintPetals();
      return;
    }
    ROSE.from = Object.assign({}, ROSE.cur);
    ROSE.goal = goal;
    ROSE.t0 = performance.now();
    ROSE.dur = dur || TWEEN_MS;
    if (!ROSE.raf) ROSE.raf = window.requestAnimationFrame(stepRose);
  }
  function stepRose(now) {
    var k = Math.min(1, (now - ROSE.t0) / ROSE.dur), e = M.ease3(k);
    Object.keys(ROSE.goal).forEach(function (id) {
      var a = ROSE.from[id] || 0;
      ROSE.cur[id] = a + (ROSE.goal[id] - a) * e;
    });
    paintPetals();
    ROSE.raf = k < 1 ? window.requestAnimationFrame(stepRose) : 0;
  }
  function labelFor(id) {
    if (ROSE.label[id]) return ROSE.label[id];
    var t = svgEl('text', { class: 'tl', tabindex: '0', role: 'button', 'data-trace': 'target' }, ROSE.labelsG);
    t.textContent = BENCH.targets.filter(function (x) { return x.id === id; })[0].label;
    var ref = { target: id };
    t.addEventListener('mouseenter', function () { hoverOn(ref); });
    t.addEventListener('mouseleave', function () { hoverOff(ref); });
    t.addEventListener('focus', function () { hoverOn(ref); });
    t.addEventListener('blur', function () { hoverOff(ref); });
    t.addEventListener('click', function () { toggleHold(ref); });
    t.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleHold(ref); }
    });
    ROSE.label[id] = t;
    return t;
  }
  /* engaged targets only: an unreached target has no label at all */
  function paintLabels(snap) {
    var R = ROSE.Rout + 14;
    snap.targets.forEach(function (tg) {
      var id = tg.id;
      if (!tg.engaged) {
        if (ROSE.label[id]) { ROSE.label[id].parentNode.removeChild(ROSE.label[id]); delete ROSE.label[id]; }
        return;
      }
      var t = labelFor(id), c = SLOT[id].center, p = ptAt(R, c), cs = Math.cos(c);
      t.setAttribute('x', f(p[0]));
      t.setAttribute('y', f(p[1]));
      t.setAttribute('text-anchor', cs > 0.25 ? 'start' : cs < -0.25 ? 'end' : 'middle');
      t.setAttribute('dominant-baseline', 'central');
      t.setAttribute('aria-label', M.plain(M.describeTarget(DRUG, id)));
    });
  }
  function buildRoseKey() {
    var k = $('rose-key');
    htmlEl('span', 'lead', k, 'Petal length is binding strength');
    M.roseKeyItems(DRUG).forEach(function (it) {
      var sw = htmlEl('span', 'sw', k);
      sw.style.setProperty('--act', ACT[it.key]);
      k.appendChild(document.createTextNode(it.verb));
    });
  }

  /* ---------- symptoms: marks and rows ---------- */
  function shapeEl(kind, parent, ring) {
    var e = kind === 'cause'
      ? svgEl('path', { d: 'M0 -8 L8 0 L0 8 L-8 0 Z' }, parent)
      : svgEl('circle', { cx: 0, cy: 0, r: 7 }, parent);
    if (ring) e.setAttribute('class', 'mk-ring');
    return e;
  }
  /* one mark: a circle (relieves) or a diamond (can cause). The fill rises from the bottom as the effect builds. */
  function buildMark(sym, which, parent) {
    var kind = sym.adv ? 'cause' : 'relieve';
    var svg = svgEl('svg', { class: 'mk mk-' + kind + ' is-absent', viewBox: '-10 -10 20 20', 'aria-hidden': 'true', focusable: 'false' }, parent);
    var uid = 'cp-' + which + '-' + sym.id;
    var defs = svgEl('defs', null, svg);
    var cp = svgEl('clipPath', { id: uid }, defs);
    shapeEl(kind, cp, false);
    var fill = svgEl('rect', { class: 'mk-fill', x: -10, y: 10, width: 20, height: 0, 'clip-path': 'url(#' + uid + ')' }, svg);
    shapeEl(kind, svg, true);
    return { svg: svg, fill: fill };
  }
  function setMark(m, st, colour) {
    m.svg.classList.toggle('is-absent', !!st.absent);
    m.svg.classList.toggle('is-live', !!st.live);
    m.svg.classList.toggle('is-pending', !st.absent && !st.live);
    m.svg.style.setProperty('--act', colour || 'transparent');
    var h = 20 * Math.max(0, Math.min(1, st.fill || 0));
    m.fill.setAttribute('y', f(10 - h));
    m.fill.setAttribute('height', f(h));
  }
  function buildRow(sym, ul) {
    var li = htmlEl('li', 'row-li', ul);
    var b = htmlEl('button', 'row', li);
    b.type = 'button';
    b.setAttribute('data-trace', 'symptom');
    b.setAttribute('data-sym', sym.id);
    var pin = buildMark(sym, 'pin', b);
    var now = buildMark(sym, 'now', b);
    htmlEl('span', 'name', b, sym.label);
    rows[sym.id] = { sym: sym, btn: b, pin: pin, now: now };
    var ref = { symptom: sym.id };
    b.addEventListener('mouseenter', function () { hoverOn(ref); });
    b.addEventListener('mouseleave', function () { hoverOff(ref); });
    b.addEventListener('focus', function () { hoverOn(ref); });
    b.addEventListener('blur', function () { hoverOff(ref); });
    b.addEventListener('click', function () { toggleHold(ref); });
    return b;
  }
  function buildGroup(view, anchor, head, syms, parent, side) {
    var g = htmlEl('div', 'group key-reveal only-' + view, parent);
    g.setAttribute('data-anchor', anchor);
    var h = htmlEl('h2', null, g, head);
    var ul = htmlEl('ul', 'rows', g);
    syms.forEach(function (s) { buildRow(s, ul); });
    return { view: view, anchor: anchor, side: side, el: g, head: h };
  }
  function buildSource(rg, parent) {
    var key = rg.source;
    var el = htmlEl('div', 'src key-reveal only-mind', parent);
    htmlEl('span', 'dot', el);
    var text = htmlEl('div', 'src-text', el);
    htmlEl('span', 'src-name', text, cap(BENCH.sources[key].label));
    htmlEl('span', 'src-to', text, 'feeds ' + rg.label);
    sourceEl[key] = el;
    return { key: key, region: rg.id, el: el };
  }
  function buildColumns() {
    var colL = $('col-left'), colR = $('col-right');
    D.regions.forEach(function (rg) {
      var syms = D.mind.filter(function (s) { return s.region === rg.id; });
      groups.push(buildGroup('mind', rg.id, cap(rg.label), syms, colL, 'left'));
    });
    D.regions.forEach(function (rg) {
      if (rg.source) sources.push(buildSource(rg, colR));
    });
    D.organs.forEach(function (o) {
      var side = BODY_SIDE[o.id] || 'left';
      var syms = D.body.filter(function (s) { return s.region === o.id; });
      groups.push(buildGroup('body', o.id, cap(o.label), syms, side === 'left' ? colL : colR, side));
    });
  }

  /* ---------- figures: the brain and the body, with their leaders and nodes ---------- */
  function buildFigures() {
    $('brain').setAttribute('viewBox', FIG.brainAnatomical.viewBox.join(' '));
    $('body').setAttribute('viewBox', FIG.body.viewBox.join(' '));
    var bg = $('brain-g');
    bg.innerHTML = FIG.brainAnatomical.markup;
    bg.querySelectorAll('path, ellipse').forEach(function (el) {
      if (el.classList.contains('projected')) el.classList.add('fade');
      else el.classList.add('draw');
    });
    Object.keys(BRAIN_EL).forEach(function (k) { brainEls[k] = document.getElementById(BRAIN_EL[k]); });
    var R = FIG.brainAnatomical.routes;
    [['lc', 'pfc', R['lc-pfc']], ['sn', 'str', R['sn-str']], ['vta', 'nac', R['vta-nac']],
     ['tmn', 'hyp', TMN_HYP], ['raphe', 'amy', R['raphe-amy']]].forEach(function (rd) {
      routes[rd[0]] = svgEl('path', { class: 'route draw', d: rd[2], pathLength: '1', id: 'rt-' + rd[0] + '-' + rd[1] }, bg);
    });
    var bd = $('body-g');
    bd.innerHTML = FIG.body.markup;
    bd.querySelectorAll('path').forEach(function (p) { p.classList.add('draw'); });
    Object.keys(BODY_EL).forEach(function (k) { bodyEls[k] = document.getElementById(BODY_EL[k]); });
  }
  function buildNodes() {
    var ov = $('overlay');
    REGIONS.forEach(function (k) { nodes[k] = svgEl('circle', { class: 'node only-mind', r: 5, 'data-key': k }, ov); });
    SOURCES.forEach(function (k) { nodes[k] = svgEl('circle', { class: 'node src-node only-mind', r: 3.5, 'data-key': k }, ov); });
    BODY_ORGANS.forEach(function (k) { nodes[k] = svgEl('circle', { class: 'node only-body', r: 5, 'data-key': k }, ov); });
    /* one leader per group (left or right) and per source; keys are the anchors */
    groups.forEach(function (g) {
      leaders[g.anchor] = svgEl('path', { class: 'leader draw only-' + g.view, pathLength: '1' }, ov);
    });
    sources.forEach(function (s) {
      leaders[s.key] = svgEl('path', { class: 'leader draw only-mind', pathLength: '1' }, ov);
    });
  }
  /* the brain is a 620 x 488 view with its silhouette x 62..556; the body is 480 x 1028 */
  function layoutFigure() {
    var stage = $('stage'), W = stage.clientWidth, H = stage.clientHeight;
    var padL = parseFloat(getComputedStyle(stage).paddingLeft) || 0;
    var sx = stage.offsetLeft, sy = stage.offsetTop;
    var inner = W - 2 * padL;
    var sb = Math.max(0.2, Math.min(inner / 494, H / 470));
    var bl = W / 2 - 309 * sb, bt = (H - 488 * sb) / 2;
    place($('brain'), bl, bt, 620 * sb, 488 * sb);
    var sy2 = Math.max(0.2, Math.min((H * 0.94) / 1028, inner / 480));
    var yl = (W - 480 * sy2) / 2, yt = (H - 1028 * sy2) / 2;
    place($('body'), yl, yt, 480 * sy2, 1028 * sy2);
    var ox = sx + padL, oy = sy;   /* stage content origin, in figure coordinates */
    var anc = FIG.brainAnatomical.anchors;
    geo.mind = {};
    Object.keys(anc).forEach(function (k) {
      geo.mind[k] = { x: sx + bl + anc[k][0] * sb, y: sy + bt + (anc[k][1] - 24) * sb };
    });
    var ab = FIG.body.anchors;
    geo.body = {};
    Object.keys(ab).forEach(function (k) {
      geo.body[k] = { x: sx + yl + (ab[k][0] + 240) * sy2, y: sy + yt + (ab[k][1] + 14) * sy2 };
    });
    $('overlay').setAttribute('viewBox', '0 0 ' + $('figure').clientWidth + ' ' + $('figure').clientHeight);
    return { ox: ox, oy: oy, padL: padL, W: W, H: H, sx: sx, sy: sy };
  }
  function place(el, x, y, w, h) {
    el.style.left = f(x) + 'px';
    el.style.top = f(y) + 'px';
    el.style.width = f(w) + 'px';
    el.style.height = f(h) + 'px';
    el.setAttribute('width', f(w));
    el.setAttribute('height', f(h));
  }
  /* every ordering of n items, for the search below */
  function permutations(n) {
    var out = [], a = [];
    for (var i = 0; i < n; i++) a.push(i);
    (function rec(k) {
      if (k === n) { out.push(a.slice()); return; }
      for (var j = k; j < n; j++) {
        var t = a[k]; a[k] = a[j]; a[j] = t;
        rec(k + 1);
        t = a[k]; a[k] = a[j]; a[j] = t;
      }
    })(0);
    return out;
  }
  function segCross(p1, p2, p3, p4) {
    function o(a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); }
    return (o(p1, p2, p3) * o(p1, p2, p4) < 0) && (o(p3, p4, p1) * o(p3, p4, p2) < 0);
  }
  /* stack the items in the given order, each wanting to sit level with its anchor; push down where they collide,
     lift the stack if it runs past the bottom */
  function stackFor(items, order, minTop, maxBottom, gap) {
    var tops = [], y = -1e9;
    order.forEach(function (i) {
      var t = Math.max(items[i].want, minTop, y);
      tops[i] = t;
      y = t + items[i].h + gap;
    });
    var last = order[order.length - 1], fits = true;
    var over = tops[last] + items[last].h - maxBottom;
    if (over > 0) {
      var up = Math.min(over, tops[order[0]] - minTop);
      if (up > 0) order.forEach(function (i) { tops[i] -= up; });
      fits = tops[last] + items[last].h <= maxBottom + 0.5;
    }
    return { tops: tops, fits: fits };
  }
  /* the stack with the fewest leader crossings (then the least slant, then fits): the order is searched, not
     assumed, because the anchors of the tall groups sit almost level with one another */
  function bestStack(items, minTop, maxBottom, polyFor, gap) {
    if (!items.length) return { tops: [], polys: [], cross: 0, order: [] };
    var best = null;
    permutations(items.length).forEach(function (order) {
      var st = stackFor(items, order, minTop, maxBottom, gap);
      var polys = items.map(function (it, i) { return polyFor(it, st.tops[i] + it.mid); });
      var cross = 0;
      for (var a = 0; a < polys.length; a++) for (var b = a + 1; b < polys.length; b++) {
        for (var s = 0; s + 1 < polys[a].length; s++) for (var u = 0; u + 1 < polys[b].length; u++) {
          if (segCross(polys[a][s], polys[a][s + 1], polys[b][u], polys[b][u + 1])) cross++;
        }
      }
      var cost = 0;
      items.forEach(function (it, i) { cost += Math.abs(st.tops[i] + it.mid - it.pt.y); });
      /* keep the anatomical order (top to bottom by anchor) unless crossings force a change */
      var inv = 0;
      for (var p = 0; p < order.length; p++) for (var q = p + 1; q < order.length; q++) {
        if (items[order[p]].pt.y > items[order[q]].pt.y) inv++;
      }
      var score = cross * 1e6 + (st.fits ? 0 : 1e5) + inv * 400 + cost;
      if (!best || score < best.score) best = { score: score, tops: st.tops, polys: polys, cross: cross, order: order };
    });
    return best;
  }
  function pathOf(poly) {
    return 'M' + poly.map(function (p) { return f(p[0]) + ' ' + f(p[1]); }).join(' L');
  }
  function layoutColumns() {
    var view = S.view;
    var stage = $('stage'), fig = $('figure');
    var H = fig.clientHeight, L = $('col-left').offsetWidth, stageW = stage.offsetWidth;
    var G = parseFloat(getComputedStyle(stage).paddingLeft) || 40;
    var busL = L + G * 0.55, busR = L + stageW - G * 0.55;
    if (narrowMQ.matches) {
      groups.forEach(function (g) { g.el.style.top = ''; });
      sources.forEach(function (s) { s.el.style.top = ''; });
      return;
    }
    var left = [], right = [];
    groups.forEach(function (g) {
      if (g.view !== view) return;
      var pt = geo[view][g.anchor];
      var hh = g.head.offsetHeight, h = g.el.offsetHeight;
      var it = { el: g.el, h: h, mid: hh / 2, key: g.anchor, pt: pt, want: pt.y - hh / 2 };
      (g.side === 'left' ? left : right).push(it);
    });
    if (view === 'mind') {
      sources.forEach(function (s) {
        var pt = geo.mind[s.key], h = s.el.offsetHeight;
        right.push({ el: s.el, h: h, mid: h / 2, key: s.key, pt: pt, want: pt.y - h / 2 });
      });
    }
    var polyL = function (it, ym) { return [[L + 4, ym], [busL, ym], [it.pt.x, it.pt.y]]; };
    var polyR = function (it, ym) { return [[it.pt.x, it.pt.y], [busR, ym], [L + stageW - 4, ym]]; };
    var gap = Math.round(Math.max(6, Math.min(14, H * 0.022)));
    var keyH = $("key").offsetHeight + 28;
    var bl = bestStack(left, 32, H - 8, polyL, gap);
    var br = bestStack(right, keyH, H - 8, polyR, gap);
    left.forEach(function (it, i) {
      it.el.style.top = f(bl.tops[i]) + 'px';
      setLeader(it.key, pathOf(bl.polys[i]));
    });
    right.forEach(function (it, i) {
      it.el.style.top = f(br.tops[i]) + 'px';
      setLeader(it.key, pathOf(br.polys[i]));
    });
    layoutInfo = {
      view: view,
      leftOrder: bl.order.map(function (i) { return left[i].key; }),
      rightOrder: br.order.map(function (i) { return right[i].key; }),
      crossings: bl.cross + br.cross
    };
    Object.keys(nodes).forEach(function (k) {
      var pt = geo[view][k] || geo.mind[k] || geo.body[k];
      if (pt) { nodes[k].setAttribute('cx', f(pt.x)); nodes[k].setAttribute('cy', f(pt.y)); }
    });
  }
  var layoutInfo = null;
  function setLeader(key, d) {
    var ld = leaders[key];
    if (ld) ld.setAttribute('d', d);
  }

  /* ---------- time band: the track, its markers and its ticks ---------- */
  function buildTrack() {
    var c = $('curve');
    CURVE.base = svgEl('line', { class: 'baseline' }, c);
    CURVE.area = svgEl('path', { class: 'area' }, c);
    CURVE.line = svgEl('path', { class: 'spark' }, c);
    for (var i = 0; i < 3; i++) {
      CURVE.markers.push({ line: svgEl('line', { class: 'mline' }, c), text: svgEl('text', { class: 'mtext' }, c) });
    }
  }
  function paintTrack(snap) {
    var c = $('curve'), W = c.clientWidth, H = c.clientHeight;
    if (!W || !H) return;
    c.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var base = H - 1, hMax = H * 0.5, pts = snap.sparkline, d = '';
    pts.forEach(function (p, i) { d += (i ? 'L' : 'M') + f(p.x * W) + ' ' + f(base - p.y * hMax); });
    var area = pts.length ? d + 'L' + f(pts[pts.length - 1].x * W) + ' ' + f(base) + 'L' + f(pts[0].x * W) + ' ' + f(base) + 'Z' : '';
    CURVE.line.setAttribute('d', d);
    CURVE.area.setAttribute('d', area);
    CURVE.base.setAttribute('x1', 0); CURVE.base.setAttribute('x2', W);
    CURVE.base.setAttribute('y1', f(base)); CURVE.base.setAttribute('y2', f(base));
    snap.markers.forEach(function (m, i) {
      var mk = CURVE.markers[i], x = m.x * W;
      mk.line.setAttribute('x1', f(x)); mk.line.setAttribute('x2', f(x));
      mk.line.setAttribute('y1', f(H * 0.34)); mk.line.setAttribute('y2', f(base));
      mk.text.setAttribute('x', f(x + 6)); mk.text.setAttribute('y', 14);
      mk.text.textContent = m.text;
    });
  }
  function buildTicks() {
    var dt = $('dose-ticks');
    M.doseTicks().forEach(function (tk, i, arr) {
      var li = htmlEl('li', i === 0 ? 'is-first' : i === arr.length - 1 ? 'is-last' : '', dt, tk[1]);
      li.style.left = railLeft(tk[0]);
    });
    var tt = $('time-ticks');
    M.timeTicks().forEach(function (tk, i, arr) {
      var li = htmlEl('li', i === 0 ? 'is-first' : i === arr.length - 1 ? 'is-last' : '', tt, tk[1]);
      li.style.left = railLeft(tk[0]);
    });
  }

  /* ---------- trace: hover, focus, hold ---------- */
  function refSame(a, b) {
    if (!a || !b) return false;
    if (a.symptom != null) return a.symptom === b.symptom;
    if (a.target != null) return a.target === b.target;
    return false;
  }
  function gone(id) { return M.symptomState(DRUG, id, S) === 'gone'; }
  function hoverOn(ref) {
    if (introOn || trace.hold) return;
    if (ref.symptom != null && gone(ref.symptom)) return;
    trace.hover = ref;
    applyTrace();
  }
  function hoverOff(ref) {
    if (trace.hold) return;
    if (refSame(trace.hover, ref)) { trace.hover = null; applyTrace(); }
  }
  function toggleHold(ref) {
    if (introOn) return;
    if (ref.symptom != null && gone(ref.symptom)) return;
    if (refSame(trace.hold, ref)) trace.hold = null;
    else { trace.hold = ref; trace.hover = null; }
    applyTrace();
  }
  function release() {
    trace.hold = null;
    trace.hover = null;
    applyTrace();
  }
  function applyTrace() {
    var ref = trace.hold || trace.hover || null;
    var t = (ref && !introOn) ? M.traceFor(DRUG, ref, S) : null;
    var TG = t ? new Set(t.targets) : null, SY = t ? new Set(t.symptoms) : null, AN = t ? new Set(t.anchors) : null;
    var holdSym = trace.hold && trace.hold.symptom != null ? trace.hold.symptom : null;
    var holdTg = trace.hold && trace.hold.target != null ? trace.hold.target : null;
    Object.keys(rows).forEach(function (id) {
      var r = rows[id];
      r.btn.classList.toggle('is-traced', !!(SY && SY.has(id)));
      r.btn.classList.toggle('is-dim', !!(SY && !SY.has(id)));
      r.btn.classList.toggle('is-held', holdSym === id);
      r.btn.setAttribute('aria-pressed', holdSym === id ? 'true' : 'false');
    });
    groups.forEach(function (g) { g.el.classList.toggle('is-dim', !!(AN && !AN.has(g.anchor))); });
    sources.forEach(function (s) { s.el.classList.toggle('is-dim', !!(AN && !AN.has(s.region))); });
    Object.keys(ROSE.petal).forEach(function (id) {
      ROSE.petal[id].classList.toggle('is-dim', !!(TG && !TG.has(id)));
    });
    Object.keys(ROSE.label).forEach(function (id) {
      var l = ROSE.label[id];
      l.classList.toggle('is-traced', !!(TG && TG.has(id)));
      l.classList.toggle('is-dim', !!(TG && !TG.has(id)));
      l.classList.toggle('is-held', holdTg === id);
      l.setAttribute('aria-pressed', holdTg === id ? 'true' : 'false');
    });
    Object.keys(leaders).forEach(function (k) {
      var rg = regionOf(k);
      leaders[k].classList.toggle('is-dim', !!(AN && !AN.has(rg)));
      leaders[k].classList.toggle('is-traced', !!(AN && AN.has(rg)));
    });
    Object.keys(nodes).forEach(function (k) {
      nodes[k].classList.toggle('is-dim', !!(AN && !AN.has(regionOf(k))));
    });
    Object.keys(routes).forEach(function (k) {
      routes[k].classList.toggle('is-dim', !!(AN && !AN.has(regionOf(k))));
    });
    Object.keys(brainEls).forEach(function (k) {
      brainEls[k].classList.toggle('is-dim', !!(AN && !AN.has(regionOf(k))));
    });
    Object.keys(bodyEls).forEach(function (k) {
      bodyEls[k].classList.toggle('is-dim', !!(AN && !AN.has(k)));
    });
    $('detail').innerHTML = t ? t.detail : '';
  }

  /* ---------- paint one state ---------- */
  function setLit(key, a) {
    var on = !!(a && a.lit), col = on ? ACT[a.colourKey] : null;
    var node = nodes[key];
    if (node) { node.classList.toggle('is-lit', on); node.style.setProperty('--c', col || 'transparent'); }
    var ld = leaders[key];
    if (ld) { ld.classList.toggle('is-lit', on); ld.style.setProperty('--c', col || 'transparent'); }
    var be = brainEls[key];
    if (be) be.style.fill = on ? 'color-mix(in oklch, ' + col + ' 26%, transparent)' : '';
    var oe = bodyEls[key];
    if (oe) oe.style.setProperty('--fig-organ-fill', on ? 'color-mix(in oklch, ' + col + ' 24%, transparent)' : 'transparent');
    var se = sourceEl[key];
    if (se) { se.classList.toggle('is-lit', on); se.style.setProperty('--act', col || 'transparent'); }
    var rt = routes[key];
    if (rt) { rt.classList.toggle('is-lit', on); rt.style.setProperty('--c', col || 'transparent'); }
  }
  function paintRows(snap) {
    snap.symptoms.forEach(function (s) {
      var r = rows[s.id];
      if (!r) return;
      var col = ACT[s.colourKey];
      setMark(r.now, { absent: s.mark.now.absent, live: s.mark.now.live, fill: s.mark.now.fill }, col);
      var pinCol = S.pin != null ? ACT[M.colorKeyAt(DRUG, s.id, S.pin)] : null;
      setMark(r.pin, { absent: S.pin == null || s.mark.pin.absent, live: S.pin != null && s.mark.pin.live, fill: s.mark.pin.fill }, pinCol);
      var isGone = s.state === 'gone';
      r.btn.classList.toggle('is-gone', isGone);
      r.btn.tabIndex = isGone ? -1 : 0;
      r.btn.setAttribute('aria-disabled', isGone ? 'true' : 'false');
      r.btn.setAttribute('aria-label', M.plain(s.sentence));
    });
    if (trace.hold && trace.hold.symptom != null && gone(trace.hold.symptom)) trace.hold = null;
  }
  function paintCompare(snap) {
    var cmp = $('cmp');
    cmp.hidden = S.pin == null;
    if (S.pin == null) return;
    $('cmp-pin').textContent = String(S.pin);
    $('cmp-now').textContent = String(S.dose);
    $('cmp-unit').textContent = snap.compareUnit;
  }
  function paintDose(snap) {
    var dose = $('dose');
    dose.value = S.dose;
    dose.setAttribute('aria-valuetext', snap.doseValueText);
    $('dose-num').textContent = String(S.dose);
    var pt = $('pin-tick');
    pt.hidden = S.pin == null;
    if (S.pin != null) pt.style.left = railLeft(snap.pinFraction);
    var pin = $('pin');
    pin.textContent = snap.pinLabel;
    pin.setAttribute('aria-pressed', S.pin != null ? 'true' : 'false');
    var t = $('time');
    t.value = snap.timeSlider;
    t.setAttribute('aria-valuetext', snap.timeValueText);
    $('time-num').textContent = String(snap.timeReadout.value);
    $('time-unit').textContent = snap.timeReadout.label;
  }
  function render() {
    var snap = SNAP = M.snapshot(DRUG, S);
    paintDose(snap);
    paintCompare(snap);
    paintGhosts();
    paintLabels(snap);
    paintRows(snap);
    var A = {};
    snap.anchors.forEach(function (a) { A[a.id] = a; });
    REGIONS.forEach(function (k) { setLit(k, A[k]); });
    SOURCES.forEach(function (k) { setLit(k, A[SOURCE_REGION[k]]); });
    BODY_ORGANS.forEach(function (k) { setLit(k, A[k]); });
    paintTrack(snap);
    applyTrace();
    bench.dataset.view = S.view;
  }

  /* ---------- layout, in one pass per change ---------- */
  function layoutAll() {
    layoutRose();
    layoutFigure();
    layoutColumns();
    render();
  }
  function scheduleLayout() {
    if (layoutRaf) return;
    layoutRaf = window.requestAnimationFrame(function () { layoutRaf = 0; layoutAll(); });
  }
  function setView(v) {
    S.view = v;
    bench.dataset.view = v;
    $('view-mind').setAttribute('aria-pressed', v === 'mind' ? 'true' : 'false');
    $('view-body').setAttribute('aria-pressed', v === 'body' ? 'true' : 'false');
    trace.hover = null;
    layoutAll();
  }

  /* ---------- the arrival sequence: plain timers, so no change can cancel the reveal ---------- */
  function finishIntro() {
    introOn = false;
    root.classList.remove('is-intro');
    root.classList.add('is-in');
    if (reduce) root.classList.remove('drawing');
    render();
  }
  function runIntro() {
    clearLater();
    introOn = true;
    root.classList.add('is-intro', 'drawing');
    root.classList.remove('is-in');
    ROSE.cur = {};
    TARGETS.forEach(function (t) { ROSE.cur[t.id] = 0; });
    paintPetals();
    if (reduce) { setRoseGoals(false); finishIntro(); return; }
    later(function () { root.classList.add('is-in'); }, 150);
    later(function () { setRoseGoals(true, INTRO_TWEEN_MS); }, 1500);
    later(function () { root.classList.remove('is-intro'); }, 2000);
    later(function () { introOn = false; }, 2400);
    later(function () { finishIntro(); }, 2900);
    later(function () { root.classList.remove('drawing'); }, 5200);
  }

  /* ---------- wiring ---------- */
  function wire() {
    $('dose').addEventListener('input', function () {
      S.dose = +this.value;
      setRoseGoals(true, TWEEN_MS);
      render();
    });
    $('time').addEventListener('input', function () {
      S.t = M.hoursOfSlider(+this.value);
      render();
    });
    $('pin').addEventListener('click', function () {
      S.pin = S.pin == null ? S.dose : null;
      render();
    });
    $('view-mind').addEventListener('click', function () { setView('mind'); });
    $('view-body').addEventListener('click', function () { setView('body'); });
    $('replay').addEventListener('click', function () {
      trace.hold = null;
      trace.hover = null;
      runIntro();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      release();
      if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    });
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.closest && t.closest('button, input, a, [data-trace]')) return;
      if (trace.hold) { trace.hold = null; applyTrace(); }
    });
    window.addEventListener('resize', scheduleLayout);
  }

  function init() {
    bench.dataset.view = S.view;
    buildRose();
    buildRoseKey();
    buildFigures();
    buildTicks();
    buildColumns();
    buildNodes();
    buildTrack();
    wire();
    setRoseGoals(false);
    layoutAll();
    var start = function () { layoutAll(); if (reduce) finishIntro(); else runIntro(); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); else start();
  }

  window.BenchAtlas = {
    state: S,
    trace: trace,
    snapshot: function () { return SNAP; },
    layoutInfo: function () { return layoutInfo; },
    leaderCrossings: function () {
      var segs = [];
      Object.keys(leaders).forEach(function (k) {
        var d = leaders[k].getAttribute('d') || '';
        var p = d.match(/-?[\d.]+/g);
        if (!p || p.length < 4 || leaders[k].classList.contains('only-body') && S.view === 'mind') return;
        var pts = []; for (var i = 0; i + 1 < p.length; i += 2) pts.push([+p[i], +p[i + 1]]);
        for (var j = 0; j + 1 < pts.length; j++) segs.push({ k: k, a: pts[j], b: pts[j + 1] });
      });
      var pairs = [];
      function cross(p1, p2, p3, p4) {
        function o(a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); }
        return (o(p1, p2, p3) * o(p1, p2, p4) < 0) && (o(p3, p4, p1) * o(p3, p4, p2) < 0);
      }
      for (var a = 0; a < segs.length; a++) for (var b = a + 1; b < segs.length; b++) {
        if (segs[a].k !== segs[b].k && cross(segs[a].a, segs[a].b, segs[b].a, segs[b].b)) pairs.push(segs[a].k + 'x' + segs[b].k);
      }
      return { n: pairs.length, pairs: pairs };
    },
    replay: runIntro,
    layout: layoutAll
  };

  init();
})();
