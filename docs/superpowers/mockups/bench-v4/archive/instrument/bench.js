/* The Instrument: medication bench, bench-v4.
 *
 * Behaviour comes from ../model.js (BenchModel) and ../data/quetiapine.js (BENCH). Figures come
 * from ../figures/brain-schematic.js and ../figures/body.js. This file only places and paints them.
 *
 * Rules this file follows (see bench.css for the grid and the type scale):
 *   - no timers are the only means of finishing a step; the rose tween is a rAF loop that a new
 *     tween replaces (it never awaits a promise another tween can cancel);
 *   - every label is an HTML element sized in px, placed by percentage of its figure box;
 *   - an element is in the DOM only while it is shown (unengaged targets have no label);
 *   - petal length is ringR(pKi) x engagement, so a petal at full engagement ends on its pKi ring;
 *   - nothing animates forever; leaders are measured once per render (and again after the
 *     collapse transitions finish).
 */
(function () {
  'use strict';

  var M = window.BenchModel;
  var DATA = window.BENCH;
  var FIG = window.BenchFigures;
  var DRUG = 'quetiapine';
  var drug = M.drugOf(DRUG);
  var K = M.K;
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- rose geometry: units of the 500 x 500 rose viewBox ---------- */
  var CC = 250, R0 = 30, RMAX = 168, LABEL_R = RMAX + 17;
  var ring = function (p) { return R0 + M.ringR(p) * (RMAX - R0); };
  var pt = function (a, r) { return [CC + r * Math.cos(a), CC + r * Math.sin(a)]; };
  var f1 = function (n) { return (Math.round(n * 10) / 10).toString(); };

  var ACT = { an: 'var(--act-an)', pa: 'var(--act-pa)', ri: 'var(--act-ri)', ag: 'var(--act-ag)' };

  /* ---------- state ---------- */
  var S = { dose: K.doseDefault, t: K.timeDefaultH, pin: null, view: 'mind' };
  var held = null;        /* a sticky trace ref: { target } or { symptom } */
  var hover = null;       /* transient, from the pointer */
  var focusRef = null;    /* transient, from the keyboard */
  var ready = false;      /* tracing is enabled after the arrival */
  var live = null;        /* live rose engagement, one per target (tweened) */
  var tween = null, raf = null;

  var root = document.getElementById('bench');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var el = function (tag, attrs, parent, ns) {
    var e = document.createElementNS(ns || NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(e);
    return e;
  };
  var html = function (tag, cls, parent, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  };
  var plain = function (s) { return M.plain(s); };

  /* ---------- the rose: static instrument ---------- */
  var rose = $('#rose');
  var roseLabels = $('#rose-labels');
  var slots = M.roseSlots(DRUG);
  var targets = DATA.targets;
  var roleIds = Object.keys(drug.role);

  var gRings = el('g', {}, rose);
  var rings = [];
  [{ p: K.pKiMin, c: 'ring outer' }, { p: 6, c: 'ring' }, { p: 7, c: 'ring' }, { p: 8, c: 'ring' }, { p: 9, c: 'ring' }, { p: K.pKiMax, c: 'ring outer' }].forEach(function (r, i) {
    var rad = r.p === K.pKiMax ? RMAX : ring(r.p);
    rings.push(el('circle', { class: r.c, cx: CC, cy: CC, r: f1(rad), style: '--i:' + i }, gRings));
  });
  var spokes = [];
  slots.forEach(function (s, i) {
    var e = s.center + s.half, a = pt(e, R0), b = pt(e, RMAX);
    spokes.push(el('line', { class: 'spoke', x1: f1(a[0]), y1: f1(a[1]), x2: f1(b[0]), y2: f1(b[1]), style: '--i:' + i }, gRings));
  });
  var petalLayer = el('g', {}, rose);
  var petals = {};
  var ghostLayer = el('g', {}, rose);
  var ghosts = {};
  roleIds.forEach(function (id) {
    petals[id] = el('path', { class: 'petal', fill: ACT[drug.role[id].act], 'data-trace': 't:' + id, 'data-petal': id }, petalLayer);
    ghosts[id] = el('path', { class: 'ghost', d: '' }, ghostLayer);
  });

  /* pKi tick labels sit in the annulus between rings, at 12 o'clock on the empty mu slot */
  [6, 7, 8, 9].forEach(function (p) {
    var lab = p === 9 ? '9 pKi' : String(p);
    var tk = html('span', 'tick', roseLabels, lab);
    tk.style.left = (CC + 9) / 5 + '%';
    tk.style.top = 'calc(' + ((CC - ring(p)) / 5) + '% + 6px)';
    tk.style.transform = 'none';
    tk.setAttribute('aria-hidden', 'true');
    tk.setAttribute('data-audit-ignore', 'knock-out tick: the label is set in a wall-coloured gap in its own ring');
  });

  /* the one line of rose key: length is binding strength, then one swatch per action this drug uses */
  var rosekey = $('#rosekey');
  rosekey.innerHTML = '';
  html('span', 'len', rosekey, 'Petal length is binding strength');
  M.roseKeyItems(DRUG).forEach(function (it) {
    var sp = html('span', 'sw', rosekey);
    var i = html('i', '', sp);
    i.style.setProperty('--c', ACT[it.key]);
    html('span', '', sp, it.verb);
  });

  /* ---------- petals ---------- */
  function wedge(a0, a1, r) {
    var A = pt(a0, R0), B = pt(a0, r), C = pt(a1, r), E = pt(a1, R0);
    var big = (a1 - a0) > Math.PI ? 1 : 0;
    return 'M' + f1(A[0]) + ' ' + f1(A[1]) + ' L' + f1(B[0]) + ' ' + f1(B[1]) +
      ' A' + f1(r) + ' ' + f1(r) + ' 0 ' + big + ' 1 ' + f1(C[0]) + ' ' + f1(C[1]) +
      ' L' + f1(E[0]) + ' ' + f1(E[1]) + ' A' + f1(R0) + ' ' + f1(R0) + ' 0 ' + big + ' 0 ' + f1(A[0]) + ' ' + f1(A[1]) + ' Z';
  }
  var slotOf = {};
  slots.forEach(function (s) { slotOf[s.id] = s; });
  /* petal length: ringR(pKi) x engagement. At engagement 1 the tip sits on the pKi ring. */
  function petalR(id, e) {
    var role = drug.role[id];
    var p = role.ext || drug.bind[id];
    return R0 + M.ringR(p) * e * (RMAX - R0);
  }
  function paintPetals() {
    roleIds.forEach(function (id) {
      var i = targets.findIndex(function (t) { return t.id === id; });
      var e = live[i];
      var s = slotOf[id];
      var hw = s.half * 0.86;
      var p = petals[id];
      if (e <= K.paintFloor) { p.setAttribute('visibility', 'hidden'); return; }
      p.setAttribute('visibility', 'visible');
      p.setAttribute('d', wedge(s.center - hw, s.center + hw, petalR(id, e)));
    });
  }
  function paintGhosts() {
    roleIds.forEach(function (id) {
      var g = ghosts[id];
      if (S.pin == null) { g.setAttribute('visibility', 'hidden'); return; }
      var e = M.engagementAt(drug, id, S.pin);
      if (e <= K.paintFloor) { g.setAttribute('visibility', 'hidden'); return; }
      var s = slotOf[id], hw = s.half * 0.86;
      g.setAttribute('visibility', 'visible');
      g.setAttribute('d', wedge(s.center - hw, s.center + hw, petalR(id, e)));
    });
  }

  /* the tween: a rAF loop. A new tween replaces the current one and starts from where the petals are,
     so no promise can be cancelled out from under the caller. */
  function goal() { return targets.map(function (t) { return M.engagementAt(drug, t.id, S.dose); }); }
  function startTween(dur, stagger) {
    var to = goal();
    if (reduce || !live) { live = to; paintPetals(); return; }
    tween = { from: live.slice(), to: to, t0: performance.now(), dur: dur, stagger: stagger };
    if (!raf) raf = requestAnimationFrame(step);
  }
  function step(now) {
    raf = null;
    if (!tween) return;
    var done = true;
    for (var i = 0; i < live.length; i++) {
      var k = Math.min(1, Math.max(0, (now - tween.t0 - i * tween.stagger) / tween.dur));
      if (k < 1) done = false;
      var ease = 1 - Math.pow(1 - k, 3);
      live[i] = tween.from[i] + (tween.to[i] - tween.from[i]) * ease;
    }
    paintPetals();
    if (done) tween = null;
    else raf = requestAnimationFrame(step);
  }

  /* ---------- rose labels: engaged targets only; absence is the empty slot ---------- */
  var axisEls = {};
  function labelPos(center) {
    var p = pt(center, LABEL_R);
    var c = Math.cos(center), s = Math.sin(center);
    var tx = c > 0.35 ? '0%' : c < -0.35 ? '-100%' : '-50%';
    var ty = s > 0.35 ? '0%' : s < -0.35 ? '-100%' : '-50%';
    return { x: p[0] / 5, y: p[1] / 5, tx: tx, ty: ty };
  }
  function paintAxis(snap) {
    var keep = {};
    snap.targets.forEach(function (t, i) {
      if (!t.engaged) return;
      keep[t.id] = true;
      var slot = slotOf[t.id];
      var b = axisEls[t.id];
      if (!b) {
        b = html('button', 'axis', roseLabels, t.label);
        b.type = 'button';
        b.setAttribute('data-trace', 't:' + t.id);
        axisEls[t.id] = b;
      }
      var pos = labelPos(slot.center);
      b.style.left = pos.x + '%';
      b.style.top = pos.y + '%';
      b.style.transform = 'translate(' + pos.tx + ',' + pos.ty + ')';
      b.setAttribute('aria-label', plain(M.describeTarget(DRUG, t.id)));
      b.title = plain(M.describeTarget(DRUG, t.id));
    });
    Object.keys(axisEls).forEach(function (id) {
      if (!keep[id]) { axisEls[id].remove(); delete axisEls[id]; }
    });
  }

  /* ---------- dose and time scales ---------- */
  var doseScale = $('#dose-scale');
  var doseFrac = function (d) { return (d - K.doseMin) / (K.doseMax - K.doseMin) * 100; };
  for (var d = K.doseMin; d <= K.doseMax; d += K.doseStep) {
    var major = [25, 200, 400, 600, 800].indexOf(d) >= 0;
    var tk = html('span', major ? 'mj' : 'mn', doseScale);
    tk.style.left = doseFrac(d) + '%';
  }
  [[25, 'first'], [200, ''], [400, ''], [600, ''], [800, 'last']].forEach(function (p) {
    var lb = html('span', 'lbl' + (p[1] ? ' ' + p[1] : ''), doseScale, String(p[0]));
    lb.style.left = doseFrac(p[0]) + '%';
  });

  var timeScale = $('#time-scale');
  var xOf = function (h) { return M.xOf(h) * 100; };
  var majorsT = [[1, '1 hour', 'first'], [24, '1 day', ''], [168, '1 week', ''], [K.timeMaxH, '8 weeks', 'last']];
  var minorsT = [2, 3, 4, 5, 6, 7, 8, 9, 48, 72, 96, 120, 144, 336, 504, 672, 840, 1008, 1176];
  minorsT.forEach(function (h) {
    var tk = html('span', 'mn', timeScale);
    tk.style.left = xOf(h) + '%';
  });
  majorsT.forEach(function (m) {
    var tk = html('span', 'mj', timeScale);
    tk.style.left = xOf(m[0]) + '%';
    var lb = html('span', 'lbl' + (m[2] ? ' ' + m[2] : ''), timeScale, m[1]);
    lb.style.left = xOf(m[0]) + '%';
  });

  /* ---------- the concentration track ---------- */
  var sparkSvg = $('#spark');
  var sparkArea = el('path', { class: 'spark-area', d: '' }, sparkSvg);
  var sparkLine = el('path', { class: 'spark-line', d: '' }, sparkSvg);
  var pkLayer = el('g', {}, sparkSvg);
  var pkLabelsEl = $('#pk-labels');
  var pkMarks = M.pkMarkers(DRUG);
  pkMarks.forEach(function (m) {
    el('line', { class: 'pk-mark', x1: f1(m.x * 1000), x2: f1(m.x * 1000), y1: 0, y2: 100 }, pkLayer);
    var lb = html('span', 'pk-label' + (m.id === 'half' ? ' r2' : ''), pkLabelsEl, m.text);
    lb.style.left = (m.x * 100) + '%';
  });
  var nowLine = $('#now-line');

  /* ---------- the brain (Mind) and the body (Body) ---------- */
  var figBox = $('#fig-box');
  var brainSvg = $('#fig');
  var brainMarkup = FIG.brainSchematic.markup
    .replace(/<path class="stroke route" id="rt-tmn-pfc"[^>]*\/>/, '');
  /* the viewBox is mirrored so the frontal lobe faces the register; everything in the group is in
     the original brain's coordinates, and MIRROR maps an original x to its drawn x */
  var MIRROR = 560;
  var mx = function (x) { return MIRROR - x; };
  var A = FIG.brainSchematic.anchors;
  var mirrored = {};
  Object.keys(A).forEach(function (k) { mirrored[k] = [mx(A[k][0]), A[k][1]]; });

  /* the hypothalamus is fed by the tuberomammillary nucleus (BENCH data), so the route is drawn to it */
  var tmnO = A.tmn, hypO = A.hyp;
  var dvx = hypO[0] - tmnO[0], dvy = hypO[1] - tmnO[1], dl = Math.hypot(dvx, dvy);
  var ux = dvx / dl, uy = dvy / dl, nx = -uy, ny = ux;
  var sO = [tmnO[0] + ux * 4.5, tmnO[1] + uy * 4.5], eO = [hypO[0] - ux * 6, hypO[1] - uy * 6];
  var cO = [(sO[0] + eO[0]) / 2 + nx * 5, (sO[1] + eO[1]) / 2 + ny * 5];
  var tmnHypD = 'M' + f1(sO[0]) + ' ' + f1(sO[1]) + ' Q' + f1(cO[0]) + ' ' + f1(cO[1]) + ' ' + f1(eO[0]) + ' ' + f1(eO[1]);
  brainSvg.innerHTML = '<g transform="translate(' + MIRROR + ' 0) scale(-1 1)">' + brainMarkup +
    '<path class="route" id="rt-tmn-hyp" d="' + tmnHypD + '"/></g><g id="src-leaders"></g>';
  var brainBody = brainSvg.querySelector('g');

  /* the source nuclei: labelled to the lower right, out of the routes' way */
  var srcOrder = ['tmn', 'lc', 'sn', 'vta', 'raphe'];
  var srcRows = {};
  var srcLabelX = 282;
  var srcRowY = [352, 378, 404, 430, 456];
  var srcLayer = $('#src-leaders');
  var srcLabels = {};
  srcOrder.slice().sort(function (a, b) { return mirrored[a][1] - mirrored[b][1]; }).forEach(function (k, i) {
    srcRows[k] = srcRowY[i];
  });
  var figLabels = $('#fig-labels');
  var brainSources = DATA.drugs[DRUG].regions.map(function (r) { return r.source; });
  srcOrder.forEach(function (k) {
    var src = mirrored[k];
    var y = srcRows[k];
    var ddx = srcLabelX - 6 - src[0], ddy = y - src[1], dd = Math.hypot(ddx, ddy);
    var sx = src[0] + ddx / dd * 5.2, sy = src[1] + ddy / dd * 5.2;
    el('line', { class: 'srcleader', x1: f1(sx), y1: f1(sy), x2: f1(srcLabelX - 6), y2: f1(y) }, srcLayer);
    var lb = html('span', 'src', figLabels, DATA.sources[k].label);
    lb.style.left = ((srcLabelX - 40) / 520 * 100) + '%';
    lb.style.top = ((y - 66) / 440 * 100) + '%';
    lb.setAttribute('data-src', k);
    srcLabels[k] = lb;
  });

  /* the circuit each target is reached by; the regions' rings and the sources' discs are the figure's */
  var circuitOf = { pfc: 'lc-pfc', str: 'sn-str', nac: 'vta-nac', amy: 'raphe-amy', hyp: 'tmn-hyp' };
  var sourceOf = { pfc: 'lc', str: 'sn', nac: 'vta', amy: 'raphe', hyp: 'tmn' };

  /* the body */
  var bodyBox = null, bodySvg = null, bodyOrgans = {};
  function mountBody() {
    if (bodySvg) return;
    bodySvg = el('svg', { viewBox: FIG.body.viewBox.join(' '), role: 'img', 'aria-label': 'Body outline, with the places physical effects appear', class: 'body-svg' });
    bodySvg.innerHTML = FIG.body.markup;
    bodySvg.style.display = 'none';
    figBox.appendChild(bodySvg);
    var AO = FIG.body.anchors;
    DATA.drugs[DRUG].organs.forEach(function (o) {
      var a = AO[o.id];
      var c = el('circle', { class: 'node', cx: a[0], cy: a[1], r: 6, id: 'n-' + o.id, 'data-organ-node': o.id }, bodySvg);
      bodyOrgans[o.id] = { node: c, pos: a };
    });
  }

  /* ---------- the register ---------- */
  var keyMind = $('#key-mind');
  var keyBody = $('#key-body');
  var rowEls = {};   /* symptom id -> { row, btn, pinMk, nowMk, nm, via } */
  var groupEls = {}; /* anchor id -> { li, list } */

  function markShapeFor(adv) {
    return adv ? 'M0,-9 L9,0 L0,9 L-9,0 Z' : null;
  }
  function buildMark(kind, sid, adv) {
    var svg = el('svg', { class: 'mk ' + kind, viewBox: '-11 -11 22 22', 'aria-hidden': 'true', focusable: 'false' });
    var cp = el('clipPath', { id: 'cp-' + kind + '-' + sid }, svg);
    var outline;
    if (adv) {
      outline = el('path', { d: markShapeFor(true) }, cp);
    } else {
      outline = el('circle', { cx: 0, cy: 0, r: 9 }, cp);
    }
    el('rect', { class: 'fillshape', x: -11, y: 11, width: 22, height: 0, 'clip-path': 'url(#cp-' + kind + '-' + sid + ')' }, svg);
    var shape = adv ? el('path', { class: 'shape', d: markShapeFor(true) }, svg) : el('circle', { class: 'shape', cx: 0, cy: 0, r: 9 }, svg);
    return svg;
  }
  function buildRow(sym, parentList) {
    var li = html('li', 'row', parentList);
    var inner = html('div', 'row-in', li);
    var btn = html('button', 'sym', inner);
    btn.type = 'button';
    btn.setAttribute('data-trace', 's:' + sym.id);
    btn.setAttribute('aria-pressed', 'false');
    var pinMk = buildMark('pin-mk', sym.id, sym.adv);
    var nowMk = buildMark('now-mk', sym.id, sym.adv);
    pinMk.classList.add('pin-mk');
    btn.appendChild(pinMk);
    btn.appendChild(nowMk);
    var nm = html('span', 'nm', btn);
    nm.appendChild(document.createTextNode(sym.label));
    var via = html('span', 'via', nm, ' · ' + sym.via.map(function (id) { return M.labelOf(id); }).join(' · '));
    rowEls[sym.id] = { li: li, btn: btn, pinMk: pinMk, nowMk: nowMk, nm: nm, via: via };
    return li;
  }
  function buildGroup(anchor, syms, list, kind) {
    var li = html('li', 'grp', list);
    var inner = html('div', 'grp-in', li);
    var h = html('h3', 'rgn', inner, anchor.label);
    h.setAttribute('data-anchor', anchor.id);
    var ul = html('ul', 'syms', inner);
    syms.forEach(function (s) { buildRow(s, ul); });
    groupEls[anchor.id] = { li: li, h: h, kind: kind };
  }
  var mindRegions = DATA.drugs[DRUG].regions.slice().sort(function (a, b) { return mirrored[a.id][1] - mirrored[b.id][1]; });
  mindRegions.forEach(function (r) {
    var syms = DATA.drugs[DRUG].mind.filter(function (s) { return s.region === r.id; });
    if (syms.length) buildGroup(r, syms, keyMind, 'region');
  });
  var bodyOrganOrder = ['head', 'heart', 'metab', 'gut'];
  bodyOrganOrder.forEach(function (oid) {
    var o = DATA.drugs[DRUG].organs.find(function (x) { return x.id === oid; });
    var syms = DATA.drugs[DRUG].body.filter(function (s) { return s.region === oid; });
    if (syms.length) buildGroup(o, syms, keyBody, 'organ');
  });

  /* ---------- the figure's paint for one state ---------- */
  var colorOf = function (k) { return k ? ACT[k] : 'var(--brass)'; };
  function paintFigure(snap) {
    var lit = {};
    snap.anchors.forEach(function (a) { lit[a.id] = a; });
    if (S.view === 'mind') {
      Object.keys(circuitOf).forEach(function (rid) {
        var a = lit[rid];
        var isLit = !!(a && a.lit);
        var c = isLit ? colorOf(a.colourKey) : null;
        var route = brainBody.querySelector('#rt-' + circuitOf[rid]);
        var ringEl = brainBody.querySelector('#r-' + rid);
        var srcEl = brainBody.querySelector('#s-' + sourceOf[rid]);
        if (route) {
          route.classList.toggle('lit', isLit);
          if (isLit) route.style.setProperty('--c', c); else route.style.removeProperty('--c');
        }
        if (ringEl) {
          ringEl.classList.toggle('lit', isLit);
          if (isLit) ringEl.style.setProperty('--c', c); else ringEl.style.removeProperty('--c');
        }
        if (srcEl) {
          srcEl.classList.toggle('lit', isLit);
          if (isLit) srcEl.style.setProperty('--c', c); else srcEl.style.removeProperty('--c');
        }
        if (srcLabels[sourceOf[rid]]) srcLabels[sourceOf[rid]].classList.toggle('lit', isLit);
      });
    } else if (bodySvg) {
      var ORG = { head: ['r-head', 'r-eyes', 'r-mouth'], heart: ['r-heart', 'r-vessels'], metab: ['r-liver', 'r-stomach', 'r-pancreas'], gut: ['r-gut', 'r-bladder'] };
      Object.keys(ORG).forEach(function (oid) {
        var a = lit[oid];
        var isLit = !!(a && a.lit);
        var c = isLit ? colorOf(a.colourKey) : null;
        ORG[oid].forEach(function (rid) {
          var g = bodySvg.querySelector('#' + rid);
          if (!g) return;
          g.classList.toggle('lit', isLit);
          if (isLit) { g.style.setProperty('--c', c); g.style.setProperty('--c-fill', c.replace(')', ' / 0.2)')); }
          else { g.style.removeProperty('--c'); g.style.removeProperty('--c-fill'); }
        });
        var o = bodyOrgans[oid];
        if (o) {
          o.node.classList.toggle('lit', isLit);
          if (isLit) o.node.style.setProperty('--c', c); else o.node.style.removeProperty('--c');
        }
      });
    }
  }

  /* ---------- rendering the state ---------- */
  var doseNum = $('#dose-num'), doseUnit = $('#dose-unit');
  var timeNum = $('#time-num'), timeUnit = $('#time-unit');
  var doseInput = $('#dose'), timeInput = $('#time');
  var pinBtn = $('#pin'), pinTick = $('#pin-tick');
  var colsEl = $('#cols');
  var detailEl = $('#detail');
  var sparkW = 1000, sparkH = 100;

  function render(opts) {
    opts = opts || {};
    var snap = M.snapshot(DRUG, { dose: S.dose, t: S.t, pin: S.pin });
    var comparing = S.pin != null;
    root.classList.toggle('is-comparing', comparing);

    /* a held target the dose no longer reaches is released; a held row that is gone is released */
    if (held && held.target != null && !M.engagedAt(drug, held.target, S.dose)) held = null;
    if (held && held.symptom != null) {
      var hs = snap.symptoms.find(function (x) { return x.id === held.symptom; });
      if (!hs || hs.state === 'gone') held = null;
    }

    /* readouts */
    doseNum.textContent = String(S.dose);
    doseUnit.textContent = 'mg a day';
    timeNum.textContent = String(snap.timeReadout.value);
    timeUnit.textContent = snap.timeReadout.label;
    doseInput.value = String(S.dose);
    doseInput.setAttribute('aria-valuetext', snap.doseValueText);
    timeInput.value = String(snap.timeSlider);
    timeInput.setAttribute('aria-valuetext', snap.timeValueText);
    pinBtn.textContent = snap.pinLabel;
    pinBtn.setAttribute('aria-pressed', comparing ? 'true' : 'false');
    pinTick.style.left = comparing ? (snap.pinFraction * 100) + '%' : '0%';
    var f = snap.doseFraction * 100;
    pinTick.style.left = comparing ? (snap.pinFraction * 100) + '%' : '0%';

    /* the rose: a dose change tweens; a time or compare change does not; the arrival drives its own */
    if (!opts.keepRose) {
      if (opts.tween) startTween(K.tweenMs, 0);
      else if (!tween) { live = goal(); paintPetals(); }
      else paintPetals();
    }
    if (!live) { live = goal(); }
    paintGhosts();
    paintAxis(snap);

    /* the figure and the register */
    paintFigure(snap);
    paintRegister(snap);

    /* the track */
    var pts = snap.sparkline;
    if (pts.length > 1) {
      var lineD = '', areaD = 'M0 ' + sparkH;
      pts.forEach(function (p, i) {
        var X = f1(p.x * sparkW), Y = f1(sparkH - p.y * sparkH);
        lineD += (i ? ' L' : 'M') + X + ' ' + Y;
        areaD += ' L' + X + ' ' + Y;
      });
      var lastX = f1(pts[pts.length - 1].x * sparkW);
      areaD += ' L' + lastX + ' ' + sparkH + ' Z';
      sparkLine.setAttribute('d', lineD);
      sparkArea.setAttribute('d', areaD);
    } else {
      sparkLine.setAttribute('d', '');
      sparkArea.setAttribute('d', '');
    }
    nowLine.style.left = (M.xOf(S.t) * 100) + '%';

    /* the trace */
    applyTrace();
    scheduleLeaders();
  }

  function paintRegister(snap) {
    /* the compare header: the pinned dose, the current dose, and the time point */
    if (S.pin != null) {
      colsEl.innerHTML = '<span class="cn">' + S.pin + '</span><span class="cn now">' + S.dose + '</span><span class="cu">' + snap.compareUnit + '</span>';
    } else {
      colsEl.innerHTML = '<span></span><span></span><span class="cu"></span>';
    }
    var comparing = S.pin != null;
    var anchorState = {};
    snap.anchors.forEach(function (a) { anchorState[a.id] = a; });
    snap.symptoms.forEach(function (s) {
      var r = rowEls[s.id];
      if (!r) return;
      var gone = s.state === 'gone';
      r.li.classList.toggle('gone', gone);
      r.li.inert = gone;
      r.btn.classList.remove('pending', 'arriving', 'present', 'only-pin');
      if (!gone) r.btn.classList.add(s.state);
      r.btn.style.setProperty('--c', colorOf(s.colourKey));
      r.btn.setAttribute('aria-label', plain(M.describeSym(DRUG, s.id, { dose: S.dose, t: S.t, pin: S.pin })));
      r.btn.setAttribute('aria-pressed', held && held.symptom === s.id ? 'true' : 'false');
      r.btn.classList.toggle('held', !!(held && held.symptom === s.id));
      paintMark(r.nowMk, s.mark.now, s.colourKey, s.built);
      paintMark(r.pinMk, comparing ? s.mark.pin : { absent: true, live: false, fill: 0 }, colorOf && s.colourKey, s.built);
    });
    /* group collapse: a group with no shown row collapses; its heading stays with its figure */
    Object.keys(groupEls).forEach(function (aid) {
      var g = groupEls[aid];
      var a = anchorState[aid];
      if (!a) return;
      g.li.classList.toggle('is-empty', !!a.empty);
    });
    var listOn = S.view === 'mind' ? keyMind : keyBody;
    keyMind.classList.toggle('on', S.view === 'mind');
    keyBody.classList.toggle('on', S.view === 'body');
    void listOn;
  }
  function paintMark(svg, st, colourKey, built) {
    svg.classList.toggle('absent', !!st.absent);
    svg.classList.toggle('live', !!st.live);
    var c = colorOf(colourKey);
    svg.style.setProperty('--c', st.absent ? 'transparent' : c);
    var rect = svg.querySelector('.fillshape');
    var level = st.absent ? 0 : (st.fill != null ? st.fill : built);
    var h = 22 * level;
    rect.setAttribute('y', String(11 - h));
    rect.setAttribute('height', String(h));
    rect.style.fill = st.absent ? 'transparent' : c;
  }

  /* ---------- tracing: hover and focus pass through, a click holds, Escape or empty space releases ---------- */
  function parseRef(node) {
    var v = node && node.getAttribute && node.getAttribute('data-trace');
    if (!v) return null;
    return v.charAt(0) === 't' ? { target: v.slice(2) } : { symptom: v.slice(2) };
  }
  function sameRef(a, b) {
    if (!a || !b) return false;
    return (a.target != null && a.target === b.target) || (a.symptom != null && a.symptom === b.symptom);
  }
  function currentRef() { return held || hover || focusRef; }
  function traceNow() {
    var r = currentRef();
    if (!r) return null;
    var st = { dose: S.dose, t: S.t, pin: S.pin };
    return M.traceFor(DRUG, r, st);
  }

  var trackedTargetEls = function () { return $$('[data-trace^="t:"]', root); };
  function applyTrace() {
    var tr = traceNow();
    var keepT = tr ? tr.targets : null;
    var keepS = tr ? tr.symptoms : null;
    var keepA = tr ? tr.anchors : null;
    var heldRef = held;
    /* petals */
    roleIds.forEach(function (id) {
      var p = petals[id];
      p.classList.toggle('dim', !!(keepT && keepT.indexOf(id) < 0));
    });
    /* axis labels */
    Object.keys(axisEls).forEach(function (id) {
      var b = axisEls[id];
      b.classList.toggle('dim', !!(keepT && keepT.indexOf(id) < 0));
      var isHeld = !!(heldRef && heldRef.target === id);
      b.classList.toggle('held', isHeld);
      b.setAttribute('aria-pressed', isHeld ? 'true' : 'false');
    });
    /* rows */
    Object.keys(rowEls).forEach(function (sid) {
      var r = rowEls[sid];
      var kept = !!(keepS && keepS.indexOf(sid) >= 0);
      var isHeld = !!(heldRef && heldRef.symptom === sid);
      r.btn.classList.toggle('kept', kept);
      r.btn.classList.toggle('dim', !!(keepS && !kept));
      r.btn.classList.toggle('held', isHeld);
      r.btn.setAttribute('aria-pressed', isHeld ? 'true' : 'false');
    });
    /* group headings and figure anchors */
    Object.keys(groupEls).forEach(function (aid) {
      var g = groupEls[aid];
      g.h.classList.toggle('dim', !!(keepA && keepA.indexOf(aid) < 0));
    });
    if (S.view === 'mind') {
      Object.keys(circuitOf).forEach(function (rid) {
        var off = !!(keepA && keepA.indexOf(rid) < 0);
        var route = brainBody.querySelector('#rt-' + circuitOf[rid]);
        var ringEl = brainBody.querySelector('#r-' + rid);
        var srcEl = brainBody.querySelector('#s-' + sourceOf[rid]);
        if (route) route.classList.toggle('dim', off);
        if (ringEl) ringEl.classList.toggle('dim', off);
        if (srcEl) srcEl.classList.toggle('dim', off);
        if (srcLabels[sourceOf[rid]]) srcLabels[sourceOf[rid]].classList.toggle('dim', off);
      });
    }
    /* detail line: two lines reserved, empty when nothing is traced */
    detailEl.innerHTML = tr ? tr.detail : '';
    /* leaders dim with the trace */
    $$('.leaders path', root).forEach(function (p) { p.classList.toggle('dim', !!(keepA && p.getAttribute('data-anchor') && keepA.indexOf(p.getAttribute('data-anchor')) < 0)); });
    void trackedTargetEls;
  }
  function releaseAll() {
    held = null; hover = null; focusRef = null;
  }

  /* pointer and keyboard */
  document.addEventListener('pointerover', function (e) {
    if (!ready || held) return;
    var n = e.target.closest ? e.target.closest('[data-trace]') : null;
    hover = n ? parseRef(n) : null;
    applyTrace();
  });
  document.addEventListener('focusin', function (e) {
    if (!ready || held) return;
    var n = e.target.closest ? e.target.closest('[data-trace]') : null;
    focusRef = n ? parseRef(n) : null;
    applyTrace();
  });
  document.addEventListener('click', function (e) {
    if (!ready) return;
    var n = e.target.closest ? e.target.closest('[data-trace]') : null;
    if (n) {
      var ref = parseRef(n);
      if (sameRef(held, ref)) held = null; else held = ref;
      applyTrace();
      render();
      return;
    }
    if (e.target.closest && e.target.closest('input, button, a, .linkbtn, .seg')) return;
    releaseAll();
    applyTrace();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      releaseAll();
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      applyTrace();
    }
  });

  /* ---------- controls ---------- */
  doseInput.addEventListener('input', function () {
    S.dose = +doseInput.value;
    render({ tween: true });
  });
  timeInput.addEventListener('input', function () {
    S.t = M.hoursOfSlider(+timeInput.value);
    render({ tween: false });
  });
  pinBtn.addEventListener('click', function () {
    S.pin = S.pin == null ? S.dose : null;
    render({ tween: false });
  });
  function setView(v) {
    if (v === S.view) return;
    S.view = v;
    root.setAttribute('data-view', v);
    $('#v-mind').setAttribute('aria-pressed', v === 'mind' ? 'true' : 'false');
    $('#v-body').setAttribute('aria-pressed', v === 'body' ? 'true' : 'false');
    /* the Body figure and key take the place of the brain; the hold is released, a decision recorded in the report */
    releaseAll();
    brainSvg.style.display = v === 'mind' ? '' : 'none';
    if (bodySvg) bodySvg.style.display = v === 'body' ? '' : 'none';
    figBox.classList.toggle('is-body', v === 'body');
    if (v === 'body') mountBody();
    if (v === 'body') bodySvg.style.display = '';
    render({ tween: false });
  }
  $('#v-mind').addEventListener('click', function () { setView('mind'); });
  $('#v-body').addEventListener('click', function () { setView('body'); });

  /* ---------- leaders: from each shown group's node to its heading, along one bus per group ---------- */
  var leaderSvg = null, leaderTimer = null;
  function ensureLeaderSvg() {
    if (leaderSvg) return;
    leaderSvg = el('svg', { class: 'leaders', 'aria-hidden': 'true' });
    root.appendChild(leaderSvg);
  }
  function scheduleLeaders() {
    drawLeaders();
    clearTimeout(leaderTimer);
    leaderTimer = setTimeout(drawLeaders, 620);
  }
  /* lanes (figure units, mirrored brain): each leader leaves its node, joins its lane, runs straight to
     the register's left rule (the spine), and taps the spine down to its heading. Lanes are spaced at
     least 12 px apart at 1280 px and clear every node ring by more than 6 units. */
  var LANE = { pfc: [414, 170], hyp: [258, 232], str: [346, 256], nac: [376, 272], amy: [400, 292] };
  function drawLeaders() {
    ensureLeaderSvg();
    if (window.matchMedia('(max-width: 900px)').matches) { leaderSvg.innerHTML = ''; return; }
    var br = root.getBoundingClientRect();
    var box = figBox.getBoundingClientRect();
    var isBody = S.view === 'body';
    var vb = isBody ? FIG.body.viewBox : [40, 66, 520, 440];
    var sx = box.width / vb[2], sy = box.height / vb[3];
    var P = function (x, y) { return [box.left - br.left + (x - vb[0]) * sx, box.top - br.top + (y - vb[1]) * sy]; };
    var regEl = $('.reg-col').getBoundingClientRect();
    var spineX = regEl.left - br.left;
    var padL = parseFloat(getComputedStyle($('.reg-col')).paddingLeft) || 14;
    var order = [];
    Object.keys(groupEls).forEach(function (aid) {
      var g = groupEls[aid];
      if (g.kind === (isBody ? 'organ' : 'region') && !g.li.classList.contains('is-empty') && g.li.offsetParent !== null) {
        order.push({ id: aid, g: g });
      }
    });
    var parts = [];
    order.forEach(function (o) {
      var hr = o.g.h.getBoundingClientRect();
      var headY = hr.top + hr.height / 2 - br.top;
      var node, lane;
      if (isBody) {
        var on = bodyOrgans[o.id];
        if (!on) return;
        node = P(on.pos[0], on.pos[1]);
        lane = node;
      } else {
        var m = mirrored[o.id];
        node = P(m[0], m[1]);
        var l = LANE[o.id] || m;
        lane = P(l[0], l[1]);
      }
      parts.push('M' + f1(node[0] + 7) + ' ' + f1(node[1]) +
        ' L' + f1(lane[0]) + ' ' + f1(lane[1]) +
        ' L' + f1(spineX) + ' ' + f1(lane[1]) +
        ' L' + f1(spineX) + ' ' + f1(headY) +
        ' L' + f1(spineX + padL - 4) + ' ' + f1(headY));
    });
    leaderSvg.setAttribute('viewBox', '0 0 ' + f1(br.width) + ' ' + f1(br.height));
    leaderSvg.innerHTML = parts.map(function (d) { return '<path d="' + d + '"/>'; }).join('');
  }

  /* ---------- the arrival: frame and figure draw in, the rose tweens to the dose, the controls wake ---------- */
  var introTimers = [];
  function clearIntro() { introTimers.forEach(clearTimeout); introTimers = []; }
  function arrive() {
    clearIntro();
    ready = false;
    if (reduce) {
      live = goal();
      render({ tween: false });
      ready = true;
      return;
    }
    root.classList.remove('intro');
    void root.offsetWidth;
    root.classList.add('intro');
    live = targets.map(function () { return 0; });
    tween = null;
    paintPetals();
    render({ keepRose: true });
    introTimers.push(setTimeout(function () { startTween(900, 40); }, 900));
    introTimers.push(setTimeout(function () { ready = true; }, 1800));
    introTimers.push(setTimeout(function () { root.classList.remove('intro'); }, 2400));
  }
  $('#replay').addEventListener('click', function () {
    releaseAll();
    applyTrace();
    arrive();
  });

  /* ---------- boot ---------- */
  window.addEventListener('resize', scheduleLeaders);
  var boot = function () {
    live = goal();
    render({ tween: false });
    arrive();
  };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(boot); else boot();

  /* a small hook for the audit steps and for review */
  window.BenchInstrument = { state: S, render: render, setView: setView, arrive: arrive };
})();
