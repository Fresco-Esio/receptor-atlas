/* The arrange tool: a by-eye reference for the bench's layout. Open arrange.html (the bench page plus this file).

   It waits for the bench to lay itself out, then puts a handle over the figure and over each callout:
     drag a callout                 move it; its leader re-routes at 0, 45 and 90 degrees, as the page draws them
     drag the figure                move it (the callouts stay put; hold Shift to carry them with it)
     drag the figure's corner dot   resize it, from its centre
     click a handle, then arrows    nudge 1 px (Shift: 8 px)
     L, or the leader buttons       the selected callout's leader: auto, straight then 45, 45 then straight, square
     H                              hide the handles (for a clean screenshot); Ctrl+Z / Ctrl+Shift+Z undo and redo
     G, or the Grid buttons         grid lines over the page, measured from the stage's top left (8, 16, 24 or 48 px, a
                                    stronger line every fourth, the stage's centre lines dashed); a drag puts the top of what
                                    it moves on the grid, and the edge its text lines up on (left, or right for a callout set
                                    right), so callouts line up with each other (hold Alt to place freely)
     N, or "Leader to"              land each leader on its region's name (set at the top of the callout) or on the symptom
                                    row nearest the region, as the page does
   "Copy layout" puts the positions on the clipboard as JSON (also shown, to copy by hand); "Download" saves them as a file.
   The arrangement is kept in this browser per view and screen size, so a reload keeps it; "Start again" clears it.

   Nothing here changes the bench: it moves the page's own elements after the page has placed them. A window resize makes
   the page lay itself out again; the arrangement for the new size starts from that. */
(function () {
  'use strict';
  var B = window.BenchV5, FIGS = window.BenchFigures;
  var PIN_R = 7, SHOULDER = 18, LAND_GAP = 6;
  var stage = document.getElementById('stage'), figbox = document.getElementById('figbox');
  var layer, bar, sel = null, routes = {}, undo = [], redo = [], hidden = false, grid, frame, btn = {};
  /* preferences, kept across reloads: the grid's size (0: off), snapping to it, and where a leader lands */
  var pref = { grid: 16, snap: true, toName: true };
  try { Object.assign(pref, JSON.parse(localStorage.getItem('bench-v5-arrange-prefs') || '{}')); } catch (e) { /* defaults */ }
  function savePref() { try { localStorage.setItem('bench-v5-arrange-prefs', JSON.stringify(pref)); } catch (e) { /* not kept */ } }

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(tag, cls, parent, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function px(n) { return Math.round(n * 10) / 10; }
  function view() { return B.S.view; }
  function figKey() { return view() === 'mind' ? 'brainGrays' : 'bodyGrays'; }
  function callouts() { return $$('#callouts .co'); }
  function nameOf(co) { var n = $('.co-name .rn', co) || $('.co-name', co); return n ? n.lastChild.textContent : co.dataset.g; }
  function box(e) { return { x: e.offsetLeft, y: e.offsetTop, w: e.offsetWidth, h: e.offsetHeight }; }
  function storeKey() { return 'bench-v5-arrange:' + view() + ':' + stage.clientWidth + 'x' + stage.clientHeight; }

  /* ---------- geometry: the figure's viewBox, its anchors on the page ---------- */
  function vb() { return $('#fig').getAttribute('viewBox').split(/[ ,]+/).map(Number); }
  function anchor(id) {
    var a = FIGS[figKey()].anchors[id], v = vb(), f = box(figbox), k = f.w / v[2];
    return a ? [f.x + (a[0] - v[0]) * k, f.y + (a[1] - v[1]) * k] : null;
  }

  /* ---------- leaders, routed as the page routes them ---------- */
  function octi(a, s, diagFirst) {
    var dx = s[0] - a[0], dy = s[1] - a[1], ax = Math.abs(dx), ay = Math.abs(dy), sx = Math.sign(dx), sy = Math.sign(dy), m = Math.min(ax, ay);
    var mid = diagFirst ? [a[0] + sx * m, a[1] + sy * m] : ay >= ax ? [a[0], a[1] + sy * (ay - ax)] : [a[0] + sx * (ax - ay), a[1]];
    var pts = [a];
    if (Math.hypot(mid[0] - a[0], mid[1] - a[1]) > 0.5 && Math.hypot(s[0] - mid[0], s[1] - mid[1]) > 0.5) pts.push(mid);
    pts.push(s);
    return pts;
  }
  function square(a, s) { return Math.abs(s[1] - a[1]) < 0.5 || Math.abs(s[0] - a[0]) < 0.5 ? [a, s] : [a, [a[0], s[1]], s]; }
  function cost(pts) {
    var c = 0;
    for (var i = 1; i < pts.length; i++) {
      var dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1];
      c += Math.hypot(dx, dy) * (Math.abs(dx) > 0.5 && Math.abs(dy) > 0.5 ? 1.25 : 1) + (i > 1 ? 10 : 0);
    }
    return c;
  }
  var SHAPES = ['auto', 'straight', 'diag', 'square'];
  var SHAPE_NAMES = { auto: 'Auto', straight: 'Straight, then 45°', diag: '45°, then straight', square: 'Square' };
  function reroute(co) {
    var id = co.dataset.g, a = anchor(id), p = B.placed()[id];
    if (!a || !p) return;
    var r = box(co);
    /* the box's text sets toward its leader, as on the page: rows end at the end it lands on, marks on the side it lands on */
    var fromRight = a[0] > r.x + r.w / 2, end = a[1] > r.y + r.h / 2, flank = true;   /* the page sets every callout left, name first (v5.css .co) */
    /* the page's two-column plate sets every callout left, name first; otherwise the text sets toward the leader */
    co.classList.toggle('rt', !flank && fromRight); co.classList.toggle('below', !flank && end);
    /* to the name: the name heads the callout and the leader lands on it; otherwise on the symptom row nearest the region */
    co.classList.toggle('arr-name-top', pref.toName);
    var name = $('.co-name', co), rows = $$('.sym.on', co), row = pref.toName ? name : rows.length ? (end ? rows[rows.length - 1] : rows[0]) : null;
    var rowY = row ? r.y + row.offsetTop + row.offsetHeight / 2 : r.y + r.h / 2;
    var ex = fromRight ? r.x + r.w + LAND_GAP : r.x - LAND_GAP, E = [ex, rowY], Sh = [ex + (fromRight ? SHOULDER : -SHOULDER), rowY];
    /* a left-set name with the leader coming from the right: the leader runs on to the end of the name, as on the plate */
    if (flank && pref.toName && fromRight) { var rg = document.createRange(); rg.selectNodeContents(name); E = [rg.getBoundingClientRect().right - stage.getBoundingClientRect().left + LAND_GAP, rowY]; }
    var all = { straight: octi(a, Sh, false), diag: octi(a, Sh, true), square: square(a, Sh) }, want = routes[id] || 'auto', pts;
    if (want === 'auto') { pts = all.straight; ['diag', 'square'].forEach(function (n) { if (cost(all[n]) < cost(pts)) pts = all[n]; }); }
    else pts = all[want];
    pts = pts.concat([E]).map(function (q) { return q.slice(); });
    var d = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]) || 1;
    pts[0] = [pts[0][0] + (pts[1][0] - pts[0][0]) / d * PIN_R, pts[0][1] + (pts[1][1] - pts[0][1]) / d * PIN_R];
    p.line.setAttribute('points', pts.map(function (q) { return px(q[0]) + ',' + px(q[1]); }).join(' '));
    p.dot.setAttribute('cx', px(a[0])); p.dot.setAttribute('cy', px(a[1]));
  }
  function rerouteAll() { callouts().forEach(reroute); }

  /* ---------- handles ---------- */
  function build() {
    if (layer) layer.remove();
    layer = el('div', 'arr-layer', stage);
    layer.classList.toggle('off', hidden);
    var fh = el('div', 'arr-h arr-fig', layer);
    fh.dataset.k = 'fig';
    el('span', 'arr-tag', fh, view() === 'mind' ? 'Brain' : 'Body');
    el('span', 'arr-corner', fh).dataset.k = 'corner';
    callouts().forEach(function (co) {
      var h = el('div', 'arr-h arr-co', layer);
      h.dataset.k = co.dataset.g;
      el('span', 'arr-tag', h, nameOf(co));
    });
    sync();
  }
  function sync() {
    if (!layer) return;
    $$('.arr-h', layer).forEach(function (h) {
      var t = h.dataset.k === 'fig' ? figbox : $('#callouts .co[data-g="' + h.dataset.k + '"]');
      if (!t) return;
      var r = box(t);
      h.style.left = r.x + 'px'; h.style.top = r.y + 'px'; h.style.width = r.w + 'px'; h.style.height = r.h + 'px';
      h.classList.toggle('sel', sel === h.dataset.k);
      h.classList.toggle('clash', h.dataset.k !== 'fig' && clashes(h.dataset.k, r));
    });
    status();
  }
  /* a callout that overlaps another, or leaves the stage, is outlined in red */
  function clashes(id, r) {
    if (r.x < 0 || r.y < 0 || r.x + r.w > stage.clientWidth || r.y + r.h > stage.clientHeight) return true;
    return callouts().some(function (co) {
      if (co.dataset.g === id) return false;
      var o = box(co);
      return r.x < o.x + o.w && o.x < r.x + r.w && r.y < o.y + o.h && o.y < r.y + r.h;
    });
  }

  /* ---------- state: undo, keep, export ---------- */
  function snapshot() {
    var s = { fig: box(figbox), co: {}, routes: JSON.parse(JSON.stringify(routes)) };
    callouts().forEach(function (co) { s.co[co.dataset.g] = { x: co.offsetLeft, y: co.offsetTop }; });
    return s;
  }
  function restore(s) {
    if (!s) return;
    figbox.style.left = s.fig.x + 'px'; figbox.style.top = s.fig.y + 'px'; figbox.style.width = s.fig.w + 'px'; figbox.style.height = s.fig.h + 'px';
    callouts().forEach(function (co) { var c = s.co[co.dataset.g]; if (c) { co.style.left = c.x + 'px'; co.style.top = c.y + 'px'; } });
    routes = s.routes || {};
    rerouteAll(); sync();
  }
  function remember() { undo.push(JSON.stringify(snapshot())); if (undo.length > 200) undo.shift(); redo = []; }
  function keep() { try { localStorage.setItem(storeKey(), JSON.stringify(snapshot())); } catch (e) { /* private window: not kept */ } }
  function kept() { try { return JSON.parse(localStorage.getItem(storeKey()) || 'null'); } catch (e) { return null; } }

  function exportJSON() {
    var v = vb(), f = box(figbox), k = f.w / v[2], W = stage.clientWidth, H = stage.clientHeight, out = {
      note: 'Bench layout by eye, from arrange.html. Positions in px from the stage\'s top left; fig also as fractions of the stage; ' +
        'each callout also as its box corner nearest its region, in the figure\'s viewBox units.',
      view: view(), window: { w: innerWidth, h: innerHeight }, stage: { w: W, h: H },
      dose: B.S.dose, hours: Math.round(B.S.t), leaderTo: pref.toName ? 'region name' : 'nearest symptom row', grid: pref.grid || null,
      fig: { x: px(f.x), y: px(f.y), w: px(f.w), h: px(f.h), cx: +((f.x + f.w / 2) / W).toFixed(4), cy: +((f.y + f.h / 2) / H).toFixed(4), scale: +(k).toFixed(4) },
      callouts: {}
    };
    callouts().forEach(function (co) {
      var r = box(co), a = anchor(co.dataset.g), fromRight = co.classList.contains('rt'), end = co.classList.contains('below');
      var cx = fromRight ? r.x + r.w : r.x, cy = end ? r.y + r.h : r.y;
      out.callouts[co.dataset.g] = {
        name: nameOf(co), x: px(r.x), y: px(r.y), w: px(r.w), h: px(r.h), leader: routes[co.dataset.g] || 'auto',
        landsOn: (fromRight ? 'right' : 'left') + ' edge, ' + (pref.toName ? 'name' : (end ? 'bottom' : 'top') + ' row'),
        corner: { x: px(v[0] + (cx - f.x) / k), y: px(v[1] + (cy - f.y) / k) },
        region: a ? { x: px(a[0]), y: px(a[1]) } : null
      };
    });
    return JSON.stringify(out, null, 2);
  }

  /* ---------- dragging ---------- */
  var drag = null;
  function down(e) {
    var h = e.target.closest('.arr-h');
    if (!h || e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    sel = h.dataset.k; remember();
    var corner = e.target.dataset.k === 'corner';
    drag = { k: sel, corner: corner, x0: e.clientX, y0: e.clientY, fig: box(figbox), carry: e.shiftKey, co: {} };
    callouts().forEach(function (co) { drag.co[co.dataset.g] = { x: co.offsetLeft, y: co.offsetTop }; });
    h.setPointerCapture(e.pointerId);
    sync();
  }
  function move(e) {
    if (!drag) return;
    var dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (drag.k === 'fig') {
      var f = drag.fig, nf;
      if (drag.corner) {
        /* resize from the centre, keeping the figure's proportions */
        var w = Math.max(120, f.w + dx * 2), h = w * f.h / f.w;
        nf = { x: f.x + (f.w - w) / 2, y: f.y + (f.h - h) / 2, w: w, h: h };
      } else {
        nf = { x: f.x + dx, y: f.y + dy, w: f.w, h: f.h };
        var fs = snap(nf, e, false); nf.x += fs[0]; nf.y += fs[1];
      }
      figbox.style.left = nf.x + 'px'; figbox.style.top = nf.y + 'px'; figbox.style.width = nf.w + 'px'; figbox.style.height = nf.h + 'px';
      if (drag.carry || e.shiftKey) {
        /* carry the callouts: each keeps its place relative to the figure */
        var s = nf.w / f.w;
        callouts().forEach(function (co) {
          var c = drag.co[co.dataset.g], r = box(co);
          var ax = c.x + r.w / 2, ay = c.y + r.h / 2, nx = nf.x + (ax - f.x) * s, ny = nf.y + (ay - f.y) * s;
          co.style.left = (nx - r.w / 2) + 'px'; co.style.top = (ny - r.h / 2) + 'px';
        });
      } else callouts().forEach(function (co) { var c = drag.co[co.dataset.g]; co.style.left = c.x + 'px'; co.style.top = c.y + 'px'; });
    } else {
      var co = $('#callouts .co[data-g="' + drag.k + '"]'), c = drag.co[drag.k];
      var nr = { x: c.x + dx, y: c.y + dy, w: co.offsetWidth, h: co.offsetHeight }, cs = snap(nr, e, co.classList.contains('rt'));
      co.style.left = (nr.x + cs[0]) + 'px'; co.style.top = (nr.y + cs[1]) + 'px';
    }
    rerouteAll(); sync();
  }
  function up() { if (drag) { drag = null; keep(); } }
  /* the shift that puts a box's top on the grid, and its left edge (or its right, for a callout whose text is set right);
     none with the grid off or snapping off, or Alt held */
  function snap(r, e, right) {
    var g = pref.grid;
    if (!g || !pref.snap || (e && e.altKey)) return [0, 0];
    function to(a) { return Math.round(a / g) * g - a; }
    return [to(right ? r.x + r.w : r.x), to(r.y)];
  }

  /* ---------- the grid: over the whole page, measured from the stage's top left ---------- */
  function placeGrid() {
    if (!grid) { grid = el('div', 'arr-grid', document.body); frame = el('div', 'arr-frame', document.body); }
    var r = stage.getBoundingClientRect(), g = pref.grid;
    grid.classList.toggle('off', !g); frame.classList.toggle('off', !g);
    if (!g) return;
    grid.style.setProperty('--g', g + 'px');
    grid.style.setProperty('--ox', r.left + 'px'); grid.style.setProperty('--oy', r.top + 'px');
    grid.style.setProperty('--cx', (r.left + r.width / 2) + 'px'); grid.style.setProperty('--cy', (r.top + r.height / 2) + 'px');
    frame.style.left = r.left + 'px'; frame.style.top = r.top + 'px'; frame.style.width = r.width + 'px'; frame.style.height = r.height + 'px';
  }
  function setGrid(g) { if (pref.grid) pref.lastGrid = pref.grid; pref.grid = g; savePref(); placeGrid(); status(); }
  function setToName(on) {
    pref.toName = on; savePref();
    /* every region shows while arranging, even one with nothing happening (the page's All regions option) */
    if (on && !B.S.names) document.getElementById('names').click();
    rerouteAll(); sync();
  }

  function nudge(dx, dy) {
    if (!sel) return;
    remember();
    var t = sel === 'fig' ? figbox : $('#callouts .co[data-g="' + sel + '"]');
    t.style.left = (t.offsetLeft + dx) + 'px'; t.style.top = (t.offsetTop + dy) + 'px';
    rerouteAll(); sync(); keep();
  }
  function setRoute(n) {
    if (!sel || sel === 'fig') return;
    remember(); routes[sel] = n;
    rerouteAll(); sync(); keep();
  }

  /* ---------- the bar ---------- */
  function buildBar() {
    bar = el('div', 'arr-bar', document.body);
    bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Arrange');
    el('span', 'arr-title', bar, 'Arrange');
    el('span', 'arr-sel', bar);
    var lg = el('span', 'arr-grp arr-leader', bar);
    el('span', 'arr-lab', lg, 'Leader');
    SHAPES.forEach(function (n) {
      var b = el('button', '', lg, n === 'auto' ? 'Auto' : n === 'straight' ? 'Straight, 45°' : n === 'diag' ? '45°, straight' : 'Square');
      b.type = 'button'; b.dataset.route = n; b.title = SHAPE_NAMES[n];
      b.onclick = function () { setRoute(n); };
    });
    var lt = el('span', 'arr-grp arr-to', bar);
    el('span', 'arr-lab', lt, 'Leader to');
    [['name', 'Name'], ['row', 'Symptom']].forEach(function (pr) {
      var b = el('button', '', lt, pr[1]); b.type = 'button'; b.dataset.to = pr[0];
      b.onclick = function () { setToName(pr[0] === 'name'); };
    });
    var gg = el('span', 'arr-grp arr-gridsize', bar);
    el('span', 'arr-lab', gg, 'Grid');
    [0, 8, 16, 24, 48].forEach(function (g) {
      var b = el('button', '', gg, g ? String(g) : 'Off'); b.type = 'button'; b.dataset.g = String(g);
      b.onclick = function () { setGrid(g); };
    });
    btn.snap = el('button', '', gg, 'Snap'); btn.snap.type = 'button';
    btn.snap.title = 'Snap to the grid (hold Alt while dragging to place freely)';
    btn.snap.onclick = function () { pref.snap = !pref.snap; savePref(); status(); };
    var g2 = el('span', 'arr-grp', bar);
    [['Undo', function () { if (undo.length) { redo.push(JSON.stringify(snapshot())); restore(JSON.parse(undo.pop())); keep(); } }],
     ['Redo', function () { if (redo.length) { undo.push(JSON.stringify(snapshot())); restore(JSON.parse(redo.pop())); keep(); } }],
     ['Hide handles', function () { hidden = !hidden; layer.classList.toggle('off', hidden); grid.classList.toggle('bare', hidden); frame.classList.toggle('bare', hidden); this.textContent = hidden ? 'Show handles' : 'Hide handles'; }],
     ['Start again', function () { try { localStorage.removeItem(storeKey()); } catch (e) { /* nothing kept */ } routes = {}; undo = []; redo = []; sel = null; B.layout(); setTimeout(function () { build(); }, 50); }]
    ].forEach(function (pr) { var b = el('button', '', g2, pr[0]); b.type = 'button'; b.onclick = pr[1]; btn[pr[0]] = b; });
    var g3 = el('span', 'arr-grp', bar);
    var cp = el('button', 'arr-primary', g3, 'Copy layout'); cp.type = 'button';
    cp.onclick = function () {
      var t = exportJSON();
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { flash('Copied'); }, function () { show(t); });
    };
    var dl = el('button', '', g3, 'Download'); dl.type = 'button';
    dl.onclick = function () {
      var a = el('a', '', document.body); a.href = URL.createObjectURL(new Blob([exportJSON()], { type: 'application/json' }));
      a.download = 'bench-layout-' + view() + '-' + stage.clientWidth + 'x' + stage.clientHeight + '.json'; a.click(); a.remove(); flash('Downloaded');
    };
    var sh = el('button', '', g3, 'Show JSON'); sh.type = 'button'; sh.onclick = function () { show(exportJSON()); };
    el('span', 'arr-msg', bar);
    el('p', 'arr-hint', bar, 'Drag a label or the figure · corner dot resizes · Shift carries the labels with the figure · Alt skips the grid · arrows nudge (Shift ×8) · L leader shape · N leader to name · G grid · H handles');
  }
  function status() {
    if (!bar) return;
    var s = $('.arr-sel', bar);
    s.textContent = sel ? (sel === 'fig' ? (view() === 'mind' ? 'Brain' : 'Body') + ' ' + Math.round(figbox.offsetWidth) + ' px wide' : nameOf($('#callouts .co[data-g="' + sel + '"]'))) : 'Nothing selected';
    $$('.arr-leader button', bar).forEach(function (b) {
      b.disabled = !sel || sel === 'fig';
      b.setAttribute('aria-pressed', String(!!sel && sel !== 'fig' && (routes[sel] || 'auto') === b.dataset.route));
    });
    $$('.arr-to button', bar).forEach(function (b) { b.setAttribute('aria-pressed', String((b.dataset.to === 'name') === pref.toName)); });
    $$('.arr-gridsize button[data-g]', bar).forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.g === (pref.grid || 0))); });
    btn.snap.setAttribute('aria-pressed', String(pref.snap)); btn.snap.disabled = !pref.grid;
  }
  var flashT = 0;
  function flash(t) { var m = $('.arr-msg', bar); m.textContent = t; clearTimeout(flashT); flashT = setTimeout(function () { m.textContent = ''; }, 1800); }
  function show(t) {
    var d = $('.arr-json') || el('div', 'arr-json', document.body);
    d.innerHTML = '';
    var ta = el('textarea', '', d); ta.value = t; ta.readOnly = true;
    var c = el('button', '', d, 'Close'); c.type = 'button'; c.onclick = function () { d.remove(); };
    ta.focus(); ta.select();
  }

  /* ---------- start: once the page has laid itself out ---------- */
  function ready() { return figbox.offsetWidth > 0 && Object.keys(B.placed()).length > 0; }
  function start() {
    if (pref.toName && !B.S.names) document.getElementById('names').click();
    placeGrid();
    var k = kept();
    if (k) restore(k);
    /* the plate's leaders are the page's own until something moves */
    else if (!stage.classList.contains('flank')) rerouteAll();
    build();
  }
  function waitThenStart(tries) {
    if (ready()) setTimeout(start, 120);
    else if (tries > 0) setTimeout(function () { waitThenStart(tries - 1); }, 100);
  }
  buildBar();
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { setTimeout(function () { waitThenStart(60); }, 400); });

  stage.addEventListener('pointerdown', down, true);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  /* a view change or a resize lays the page out again: the handles follow (and a kept arrangement for that view and size returns) */
  ['v-mind', 'v-body'].forEach(function (id) { document.getElementById(id).addEventListener('click', function () { sel = null; routes = {}; undo = []; redo = []; setTimeout(function () { waitThenStart(30); }, 60); }); });
  /* a dose or time change folds rows in and out: once they settle, each leader finds its landing row again */
  var it = 0;
  ['dose', 'time'].forEach(function (id) { document.getElementById(id).addEventListener('input', function () { clearTimeout(it); it = setTimeout(function () { rerouteAll(); sync(); }, 450); }); });
  var rt = 0;
  window.addEventListener('resize', function () { placeGrid(); clearTimeout(rt); rt = setTimeout(function () { sel = null; routes = {}; waitThenStart(30); }, 400); });
  window.addEventListener('scroll', placeGrid, { passive: true });
  document.addEventListener('keydown', function (e) {
    if (e.target.closest && e.target.closest('input, textarea')) return;
    var mod = e.ctrlKey || e.metaKey, step = e.shiftKey ? 8 : 1;
    if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); btn[e.shiftKey ? 'Redo' : 'Undo'].click(); return; }
    var m = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (m && sel) { e.preventDefault(); nudge(m[0], m[1]); return; }
    if (e.key === 'l' || e.key === 'L') { if (sel && sel !== 'fig') setRoute(SHAPES[(SHAPES.indexOf(routes[sel] || 'auto') + 1) % SHAPES.length]); return; }
    if (e.key === 'h' || e.key === 'H') { btn['Hide handles'].click(); return; }
    if (e.key === 'g' || e.key === 'G') { setGrid(pref.grid ? 0 : (pref.lastGrid || 16)); return; }
    if (e.key === 'n' || e.key === 'N') { setToName(!pref.toName); return; }
    if (e.key === 'Escape') { sel = null; sync(); }
  });
})();
