/* The Plate: the medication bench's view. All arithmetic comes from bench-v4/model.js (window.BenchModel);
   the data from bench-v4/data/quetiapine.js (window.BENCH); the figures from bench-v4/figures/*.js.
   This file draws, wires events and keeps the tween. It owns no drug knowledge. */
(function () {
  'use strict';

  var M = window.BenchModel, D = window.BENCH, FIGS = window.BenchFigures;
  var DRUG = 'quetiapine';
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var root = document.getElementById('bench');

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
  function f1(n) { return (Math.round(n * 10) / 10).toString(); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }

  /* ---------- state ---------- */
  var S = { dose: M.K.doseDefault, t: M.K.timeDefaultH, pin: null, view: 'mind' };
  function state() { return { dose: S.dose, t: S.t, pin: S.pin }; }
  var drug = M.drugOf(DRUG);
  var TARGETS = D.targets;
  var NT = TARGETS.length;
  var ACT = { an: 'var(--act-an)', pa: 'var(--act-pa)', ri: 'var(--act-ri)', ag: 'var(--act-ag)' };
  var SLOTS = M.roseSlots(DRUG);

  /* ---------- the rose's geometry (viewBox units; the rose scales with its box) ---------- */
  var CC = 150, R0 = 16.5, RMAX = 104, LABEL_R = 118, ROSE_VB = [-40, -40, 380, 380];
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
  var gRings, gPetals, gGhosts, gLabels;
  var petalEls = {}, ghostEls = {};
  var liveE = zeros(NT);
  function zeros(n) { var a = []; for (var i = 0; i < n; i++) a.push(0); return a; }

  /* the ring numbers sit on the radial that is furthest from every spoke, so no number is struck through by one */
  function tickAngle() {
    var edges = SLOTS.map(function (s) { return s.center + s.half; });
    var best = 0, bestD = -1;
    for (var a = -Math.PI; a < Math.PI; a += 0.01) {
      var d = Infinity;
      edges.forEach(function (e) { var x = Math.abs(a - e) % (2 * Math.PI); d = Math.min(d, Math.min(x, 2 * Math.PI - x)); });
      if (d > bestD) { bestD = d; best = a; }
    }
    return best;
  }

  function buildRose() {
    rose.setAttribute('viewBox', ROSE_VB.join(' '));
    clear(rose);
    gRings = svgEl('g', {}, rose);
    [5, 6, 7, 8, 9, 9.8].forEach(function (p) {
      svgEl('circle', { class: 'ring' + (p === 5 || p === 9.8 ? ' outer' : ''), cx: CC, cy: CC, r: f1(ringR(p)) }, gRings);
    });
    var spokes = svgEl('g', {}, rose);
    SLOTS.forEach(function (s) {
      var edge = s.center + s.half, a = pt(edge, R0), b = pt(edge, RMAX);
      svgEl('line', { class: 'spoke', x1: f1(a[0]), y1: f1(a[1]), x2: f1(b[0]), y2: f1(b[1]) }, spokes);
    });
    /* ring numbers (HTML, so they keep a 13px floor) sit in the gap just outside each ring, on the three o'clock axis */
    var layer0 = document.getElementById('roselayer'); clear(layer0);
    var th = tickAngle();
    [6, 7, 8, 9].forEach(function (p) {
      var r = ringR(p) + 9, t = htmlEl('span', 'ring-tick', layer0, String(p));
      place(t, CC + r * Math.cos(th), CC + r * Math.sin(th));
      t.style.transform = 'translate(-50%, -50%)';
    });
    gPetals = svgEl('g', {}, rose);
    gGhosts = svgEl('g', {}, rose);
    gLabels = svgEl('g', {}, rose);
    petalEls = {}; ghostEls = {};
    TARGETS.forEach(function (t) {
      var role = drug.role[t.id];
      if (!role) return;
      petalEls[t.id] = svgEl('path', { class: 'petal', fill: ACT[role.act], 'data-t': t.id }, gPetals);
      ghostEls[t.id] = svgEl('path', { class: 'ghost', 'data-t': t.id }, gGhosts);
    });
  }

  /* petals: live (tweened) and ghosts (the pinned dose, drawn on top, never tweened) */
  function paintRose(e) {
    var pinOn = S.pin != null;
    TARGETS.forEach(function (t, i) {
      var slot = SLOTS[i], pe = petalEls[t.id], ge = ghostEls[t.id];
      if (pe) {
        var live = e[i] > 0.004;
        if (live) {
          var frac = M.petalFraction(DRUG, t.id, e[i]);
          pe.setAttribute('d', wedge(slot.center - slot.half * 0.86, slot.center + slot.half * 0.86, R0 + frac * (RMAX - R0)));
        } else {
          pe.setAttribute('d', '');
        }
      }
      if (ge) {
        var ge2 = pinOn ? M.engagementAt(DRUG, t.id, S.pin) : 0;
        if (ge2 > 0) {
          var f2 = M.petalFraction(DRUG, t.id, ge2);
          ge.setAttribute('d', wedge(slot.center - slot.half * 0.86, slot.center + slot.half * 0.86, R0 + f2 * (RMAX - R0)));
        } else {
          ge.setAttribute('d', '');
        }
      }
    });
  }

  /* target labels: only engaged targets have one (an unengaged slot is absence, not a faded name) */
  function renderLabels(snap) {
    var layer = $('#roselayer');
    $$('.lbl, .rose-dot').forEach(function (n) { n.parentNode.removeChild(n); });
    snap.targets.forEach(function (t, i) {
      if (!t.engaged) return;
      var slot = SLOTS[i], cx = Math.cos(slot.center), sy = Math.sin(slot.center);
      var cls = Math.abs(cx) < 0.3 ? 'a-middle' : (cx > 0 ? 'a-start' : 'a-end');
      var b = htmlEl('span', 'lbl ' + cls, layer, t.label);
      b.dataset.t = t.id;
      b.setAttribute('role', 'button');
      b.tabIndex = 0;
      b.setAttribute('aria-label', M.plain(M.describeTarget(DRUG, t.id)));
      place(b, CC + LABEL_R * cx, CC + LABEL_R * sy);
      var d = htmlEl('span', 'rose-dot', layer);
      d.dataset.t = t.id;
      place(d, CC + (RMAX + 7) * cx, CC + (RMAX + 7) * sy);
    });
  }

  function buildRoseKey() {
    var host = $('#rosekey');
    clear(host);
    htmlEl('span', 'len', host, 'Petal length is binding strength');
    M.roseKeyItems(DRUG).forEach(function (item) {
      var sw = htmlEl('span', 'sw', host);
      sw.style.setProperty('--c', ACT[item.key]);
      htmlEl('i', '', sw);
      htmlEl('span', '', sw, item.verb);
    });
  }

  /* ---------- figure: mind (brain) or body ---------- */
  var CIRCLE = 'M-7 0 A7 7 0 1 0 7 0 A7 7 0 1 0 -7 0 Z';
  var DIAMOND = 'M0 -8 L8 0 L0 8 L-8 0 Z';
  var BRAIN_ROUTES = Object.assign({}, FIGS.brainAnatomical.routes, { 'tmn-hyp': 'M280 298 C272 296 262 292 252 288' });
  var NUM_BRAIN = { pfc: [118, 226], str: [160, 252], nac: [144, 283], hyp: [256, 252], amy: [190, 364] };
  var NUM_BODY = { head: [76, 26], heart: [-30, 262], metab: [-58, 372], gut: [-64, 478] };
  var ORGAN_FILL = { head: ['r-head'], heart: ['r-heart'], gut: ['r-gut'], metab: ['r-liver'] };
  var BODY_ORDER = ['head', 'heart', 'metab', 'gut'];
  var BRAIN_FILL = { pfc: 'r-pfc', str: 'r-str', nac: 'r-nac', amy: 'r-amy' };
  var circEls = {}, nodeEls = {}, srcEls = {}, numEls = [], groupDefs = [];

  function figDef() { return S.view === 'mind' ? FIGS.brainAnatomical : FIGS.body; }
  function groupsFor(view) {
    var items = view === 'mind' ? drug.mind : drug.body;
    var order = view === 'mind' ? drug.regions.map(function (r) { return { id: r.id, label: r.label }; })
      : BODY_ORDER.map(function (id) { return { id: id, label: drug.organs.filter(function (o) { return o.id === id; })[0].label }; });
    return order.filter(function (g) { return items.some(function (s) { return s.region === g.id; }); });
  }

  function mountFigure() {
    var svg = $('#figsvg'), F = figDef();
    svg.setAttribute('viewBox', F.viewBox.join(' '));
    clear(svg);
    var title = svgEl('title', { id: 'figtitle' }, svg);
    title.textContent = S.view === 'mind' ? 'Brain, mid-sagittal section, with circuits from source nuclei' : 'Standing figure, front view, with organs';
    svg.setAttribute('aria-label', title.textContent);
    svg.insertAdjacentHTML('beforeend', F.markup);
    circEls = {}; nodeEls = {}; srcEls = {};
    var vx = F.viewBox[0], vy = F.viewBox[1], vw = F.viewBox[2], vh = F.viewBox[3];
    var box = $('#figbox');
    $$('.num').forEach(function (n) { n.parentNode.removeChild(n); });
    numEls = [];
    groupDefs = groupsFor(S.view);
    if (S.view === 'mind') {
      var circ = svgEl('g', { class: 'circuits' }, svg);
      drug.regions.forEach(function (r) {
        var key = r.source + '-' + r.id, d = BRAIN_ROUTES[key];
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
          srcEls[r.source] = svgEl('circle', { class: 'node src', cx: a[0], cy: a[1], r: 3.6 }, nodes);
        }
      });
      drug.regions.forEach(function (r) {
        var a = F.anchors[r.id];
        nodeEls[r.id] = svgEl('circle', { class: 'node', cx: a[0], cy: a[1], r: 6 }, nodes);
      });
    } else {
      var onodes = svgEl('g', { class: 'nodes' }, svg);
      BODY_ORDER.forEach(function (id) {
        var a = F.anchors[id];
        nodeEls[id] = svgEl('circle', { class: 'node', cx: a[0], cy: a[1], r: 12 }, onodes);
      });
    }
    groupDefs.forEach(function (g, i) {
      var pos = (S.view === 'mind' ? NUM_BRAIN : NUM_BODY)[g.id];
      var n = htmlEl('span', 'num', box, String(i + 1));
      n.dataset.g = g.id;
      n.style.left = ((pos[0] - vx) / vw * 100) + '%';
      n.style.top = ((pos[1] - vy) / vh * 100) + '%';
      numEls.push(n);
    });
    var cap = $('#figcap');
    cap.textContent = S.view === 'mind' ? 'Fig. 1 · Mid-sagittal section, frontal pole to the left'
      : 'Fig. 2 · Standing figure, front view, sex-neutral';
    box.style.setProperty('--ar', vw / vh);
    box.style.aspectRatio = vw + ' / ' + vh;
  }

  /* size the figure to the plate: as large as the column and the plate's height allow */
  function sizeFigure() {
    var box = $('#figbox'), plate = $('.plate'), cap = $('#figcap');
    var F = figDef(), ar = F.viewBox[2] / F.viewBox[3];
    if (window.innerWidth < 900) {
      box.style.width = '100%';
      box.style.height = (box.clientWidth / ar) + 'px';
      return;
    }
    var col = box.parentElement.clientWidth;
    var cs = window.getComputedStyle(cap);
    var h = plate.clientHeight - parseFloat(getComputedStyle(plate).paddingTop || 0) - cap.offsetHeight - 22;
    var w = Math.max(200, Math.min(col, h * ar));
    box.style.width = Math.floor(w) + 'px';
    box.style.height = Math.floor(w / ar) + 'px';
  }

  /* lights the brain or body from the anatomy rules in model.js */
  function renderFigure(snap) {
    var byId = {};
    snap.anchors.forEach(function (a) { byId[a.id] = a; });
    var trace = snap.trace || null;
    if (S.view === 'mind') {
      drug.regions.forEach(function (r) {
        var a = byId[r.id], col = a.colourKey ? ACT[a.colourKey] : 'var(--brass)';
        var c = circEls[r.id];
        if (c) {
          c.g.classList.toggle('lit', !!a.lit);
          c.g.style.setProperty('--c', col);
        }
        var nd = nodeEls[r.id];
        if (nd) { nd.classList.toggle('lit', !!a.lit); nd.style.setProperty('--c', col); }
        var src = srcEls[r.source];
        if (src) { src.classList.toggle('lit', !!a.lit); src.style.setProperty('--c', col); }
        var fillEl = document.getElementById(BRAIN_FILL[r.id] || '');
        if (fillEl) fillEl.style.fill = a.lit ? 'color-mix(in oklch, ' + col + ' 16%, transparent)' : '';
      });
    } else {
      BODY_ORDER.forEach(function (id) {
        var a = byId[id], col = a && a.colourKey ? ACT[a.colourKey] : 'var(--brass)';
        var nd = nodeEls[id];
        if (nd) { nd.classList.toggle('lit', !!(a && a.lit)); nd.style.setProperty('--c', col); }
        (ORGAN_FILL[id] || []).forEach(function (eid) {
          var g = document.getElementById(eid);
          if (g) g.style.setProperty('--fig-organ-fill', a && a.lit ? 'color-mix(in oklch, ' + col + ' 20%, transparent)' : 'transparent');
        });
      });
    }
    numEls.forEach(function (n) {
      var a = byId[n.dataset.g];
      n.classList.toggle('lit', !!(a && a.lit));
    });
  }

  /* ---------- the symptom key ---------- */
  var rowEls = {}, grpEls = [];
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
      g.style.setProperty('--i', String(gi));
      var head = htmlEl('header', 'grp-head', g);
      htmlEl('span', 'grp-n', head, String(gi + 1));
      htmlEl('h3', 'grp-name', head, cap(gd.label));
      var reg = drug.regions.filter(function (r) { return r.id === gd.id; })[0];
      if (reg && reg.source) htmlEl('span', 'grp-src', head, 'from ' + D.sources[reg.source].label);
      var list = htmlEl('div', 'rows', g);
      its.forEach(function (s) {
        var b = htmlEl('button', 'row', list);
        b.type = 'button';
        b.dataset.s = s.id;
        b.dataset.state = 'pending';
        b.setAttribute('aria-pressed', 'false');
        var mp = makeMark(b, s, 'pin'), mn = makeMark(b, s, 'now');
        mp.classList.add('mk-pin');
        mn.classList.add('mk-now');
        htmlEl('span', 'nm', b, s.label);
        htmlEl('span', 'tg', b, s.via.map(function (id) { return M.labelOf(id); }).join(' · '));
        rowEls[s.id] = { el: b, pin: mp, now: mn, sym: s };
      });
      grpEls.push({ g: g, id: gd.id, items: its });
    });
  }

  function renderKey(snap) {
    var byId = {};
    snap.symptoms.forEach(function (s) { byId[s.id] = s; });
    snap.symptoms.forEach(function (s) {
      var R = rowEls[s.id];
      if (!R) return;
      R.el.dataset.state = s.state;
      R.el.classList.toggle('live', s.state === 'arriving' || s.state === 'present');
      R.el.setAttribute('aria-label', M.plain(s.sentence));
      var col = ACT[s.colourKey] || 'var(--brass)';
      R.el.style.setProperty('--c', col);
      setMark(R.pin, s.mark.pin, col);
      setMark(R.now, s.mark.now, col);
    });
    grpEls.forEach(function (G) {
      var visible = G.items.some(function (s) { return byId[s.id] && byId[s.id].state !== 'gone'; });
      if (visible) G.g.removeAttribute('data-empty'); else G.g.setAttribute('data-empty', '');
    });
  }

  /* ---------- the time track ---------- */
  var trackSvg, areaEl, curveEl, markerEls = [], pkEl;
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
    pkEl = $('#pk');
    clear(pkEl);
    M.pkMarkers(DRUG).forEach(function (m) {
      var s = htmlEl('span', '', pkEl, m.text);
      s.style.setProperty('--x', String(m.x));
      s.dataset.id = m.id;
    });
    fillTicks($('#time-ticks'), M.timeTicks());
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
    curveEl.setAttribute('d', pts2.length > 1 ? d : '');
    areaEl.setAttribute('d', area);
    snap.markers.forEach(function (m, i) {
      var X = f1(m.x * TRACK_W);
      markerEls[i].setAttribute('x1', X); markerEls[i].setAttribute('x2', X);
    });
    $('#pintick').hidden = !snap.comparing;
    if (snap.comparing) $('#pintick').style.setProperty('--f', String(snap.pinFraction));
  }

  /* ---------- readouts ---------- */
  function updateReadouts(snap) {
    $('#dose-n').textContent = String(snap.dose);
    var dose = $('#dose');
    dose.value = String(snap.dose);
    dose.setAttribute('aria-valuetext', snap.doseValueText);
    $('#time-n').textContent = String(snap.timeReadout.value);
    $('#time-u').textContent = snap.timeReadout.label;
    var time = $('#time');
    time.value = String(snap.timeSlider);
    time.setAttribute('aria-valuetext', snap.timeValueText);
    var pin = $('#pin');
    pin.textContent = snap.pinLabel;
    pin.setAttribute('aria-pressed', snap.comparing ? 'true' : 'false');
    $('#kh-pin').textContent = snap.comparing ? String(snap.pin) : '';
    $('#kh-now').textContent = snap.comparing ? String(snap.dose) : '';
    $('#kh-unit').textContent = snap.comparing ? snap.compareUnit : '';
    $('#dose-rail').style.setProperty('--f', String(snap.doseFraction));
  }

  /* ---------- tracing: hover and focus trace; click, Enter or Space holds; Escape or empty space releases ---------- */
  var hover = null, held = null;
  function refOf(node) {
    var n = node && node.nodeType === 1 ? node : (node && node.parentElement);
    if (!n || !n.closest) return null;
    var row = n.closest('.row');
    if (row) return row.dataset.state === 'gone' ? null : { symptom: row.dataset.s };
    var lbl = n.closest('.lbl');
    if (lbl) return { target: lbl.dataset.t };
    return null;
  }
  function sameRef(a, b) { return !!a && !!b && (a.symptom || null) === (b.symptom || null) && (a.target || null) === (b.target || null); }

  function applyTrace() {
    var ref = held || hover;
    var tr = ref ? M.traceFor(DRUG, ref, state()) : null;
    Object.keys(rowEls).forEach(function (id) {
      var R = rowEls[id], on = !!tr && tr.symptoms.indexOf(id) >= 0;
      R.el.classList.toggle('in', on);
      R.el.classList.toggle('dim', !!tr && !on);
      var isHeld = !!held && held.symptom === id;
      R.el.classList.toggle('held', isHeld);
      R.el.setAttribute('aria-pressed', isHeld ? 'true' : 'false');
    });
    $$('.lbl').forEach(function (l) {
      var id = l.dataset.t, on = !!tr && tr.targets.indexOf(id) >= 0;
      l.classList.toggle('dim', !!tr && !on);
      var isHeld = !!held && held.target === id;
      l.classList.toggle('held', isHeld);
      l.setAttribute('aria-pressed', isHeld ? 'true' : 'false');
    });
    $$('.rose-dot').forEach(function (d) { d.classList.toggle('on', !!held && held.target === d.dataset.t); });
    TARGETS.forEach(function (t) {
      var pe = petalEls[t.id];
      if (pe) pe.classList.toggle('dim', !!tr && tr.targets.indexOf(t.id) < 0);
    });
    grpEls.forEach(function (G) {
      G.g.classList.toggle('dim', !!tr && tr.anchors.indexOf(G.id) < 0);
    });
    Object.keys(circEls).forEach(function (rid) {
      var on = !tr || tr.anchors.indexOf(rid) >= 0;
      circEls[rid].g.classList.toggle('dim', !on);
      if (nodeEls[rid]) nodeEls[rid].classList.toggle('dim', !on);
      if (srcEls[rid]) srcEls[rid].classList.toggle('dim', !on);
    });
    if (S.view === 'body') {
      BODY_ORDER.forEach(function (id) { if (nodeEls[id]) nodeEls[id].classList.toggle('dim', !!tr && tr.anchors.indexOf(id) < 0); });
    }
    numEls.forEach(function (n) { n.classList.toggle('dim', !!tr && tr.anchors.indexOf(n.dataset.g) < 0); });
    $('#detail').innerHTML = tr ? tr.detail : '';
  }

  function hold(r) { held = r; applyTrace(); }
  function release() { held = null; hover = null; applyTrace(); }

  /* ---------- the one render: readouts, rose labels, figure, key, track, trace ---------- */
    function render() {
    var snap = M.snapshot(DRUG, state());
    updateReadouts(snap);
    renderLabels(snap);
    paintRose(liveE);
    renderFigure(snap);
    renderKey(snap);
    renderTrack(snap);
    /* a held target the dose no longer reaches, or a held row that has gone, is released */
    if (held) {
      var ok = held.target
        ? snap.targets.some(function (t) { return t.id === held.target && t.engaged; })
        : snap.symptoms.some(function (s) { return s.id === held.symptom && s.state !== 'gone'; });
      if (!ok) held = null;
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
    }, dur + 300);
  }
  function goalNow() { return M.snapshot(DRUG, state()).targets.map(function (t) { return t.e; }); }

  /* ---------- events ---------- */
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
    $('#pin').addEventListener('click', function () {
      S.pin = S.pin == null ? S.dose : null;
      render();
    });
    $('#v-mind').addEventListener('click', function () { setView('mind'); });
    $('#v-body').addEventListener('click', function () { setView('body'); });
    $('#replay').addEventListener('click', replay);

    document.addEventListener('pointerover', function (ev) {
      if (held) return;
      var r = refOf(ev.target);
      if (sameRef(r, hover) || (!r && !hover)) return;
      hover = r;
      applyTrace();
    });
    document.addEventListener('focusin', function (ev) {
      if (held) return;
      hover = refOf(ev.target);
      applyTrace();
    });
    document.addEventListener('click', function (ev) {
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
        held = null; hover = null;
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        applyTrace();
        return;
      }
      if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.classList && ev.target.classList.contains('lbl')) {
        ev.preventDefault();
        ev.target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      }
    });
    window.addEventListener('resize', sizeFigure);
  }

  function setView(v) {
    if (S.view === v) return;
    S.view = v;
    held = null; hover = null;
    $('#v-mind').setAttribute('aria-pressed', v === 'mind' ? 'true' : 'false');
    $('#v-body').setAttribute('aria-pressed', v === 'body' ? 'true' : 'false');
    mountFigure();
    buildKey();
    sizeFigure();
    render();
    tweenRose(goalNow(), 0);
  }

  function replay() {
    held = null; hover = null;
    liveE = zeros(NT);
    root.classList.remove('intro');
    void root.offsetWidth;
    root.classList.add('intro');
    render();
    tweenRose(goalNow(), 900);
  }

  /* ---------- start ---------- */
  function init() {
    buildRose();
    buildRoseKey();
    mountFigure();
    buildKey();
    buildTrack();
    sizeFigure();
    bind();
    liveE = zeros(NT);
    render();
    tweenRose(goalNow(), reduce ? 0 : 900);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* exposed for the shoot tool's steps and for debugging; not used by the page itself */
  window.__plate = { S: S, render: render, hover: function () { return hover; }, held: function () { return held; } };
})();
