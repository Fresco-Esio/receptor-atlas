/* Layout audit, evaluated inside the page by shoot.mjs (or pasted into devtools). Returns one object.
   It measures what "sloppy" looks like in numbers:
     textOverlaps     text boxes that collide with other text
     textOnStrokes    text sitting on top of a drawn line (labels crossing leaders, outlines, pathways)
     textOnFills      text sitting on a visible fill (a caption over a filled part of a figure), not its own background
     nearMisses       edges that almost line up but don't (1-6 px apart): the signature of hand placement
     regions          rects of every [data-region] element, plus their near-misses with each other
     grid             every [data-region] edge and first-line text edge, checked against the lines the page declares
     leaders          connectors marked class="leader" or data-leader: count, longest, and crossings of a figure outline
     voids            empty horizontal bands of the content: across the frame, and within each column
     frame            how the content sits in the viewport (margins, balance, coverage)
     type             font sizes / families in use, the smallest size, low-contrast text
   Only drawing that is visible counts: display:none on any ancestor, visibility:hidden, or zero opacity hides it.
   Opt-outs: [data-audit-ignore] on decorative strokes, fills or text that may legitimately cross.
   Declared grid: comma lists of CSS lengths, resolved at audit time (calc() and vw work). Per axis the first source
   found wins: window.BENCH_GRID = {x:[...], y:[...]}, then data-grid-x / data-grid-y on <body> (then <html>), then
   --grid-x / --grid-y on :root. An axis with no declared lines is not checked; with nothing declared, grid,
   offGrid and leaders are null. An edge 0.75 to 12 px from a line is "near", further off is "far"; both count in offGrid.
   Figures: [data-figure] marks a figure; its outline is each [data-outline] geometry inside it (or the element itself). */
(async () => {
  const vw = innerWidth, vh = innerHeight;
  const r1 = n => Math.round(n * 10) / 10;
  /* display is not inherited: any ancestor with display:none hides the node. visibility is inherited, so the node's own
     computed value already reflects its ancestors (a visible child still shows under a hidden parent). */
  const hidden = el => { for (let e = el; e && e.nodeType === 1; e = e.parentElement) if (getComputedStyle(e).display === 'none') return true; return getComputedStyle(el).visibility === 'hidden'; };
  const opacityOf = el => { if (hidden(el)) return 0; let o = 1, e = el; while (e && e.nodeType === 1) { o *= +getComputedStyle(e).opacity; e = e.parentElement; } return o; };
  const ignored = el => !!el.closest('[data-audit-ignore],[aria-hidden="true"] title');
  const inView = b => b.right > 0 && b.bottom > 0 && b.left < vw && b.top < vh;
  const page = b => b.width >= 0.9 * vw && b.height >= 0.9 * vh; // a viewport-sized container is not content

  /* ---------- colour ---------- */
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const rgba = col => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = col; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0] / 255, d[1] / 255, d[2] / 255, d[3] / 255]; };
  const lin = c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  const lum = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  const bgOf = el => { let e = el; while (e && e.nodeType === 1) { if (!(e instanceof SVGElement)) { const b = rgba(getComputedStyle(e).backgroundColor); if (b[3] > 0.5) return b; } e = e.parentElement; } return rgba(getComputedStyle(document.body).backgroundColor); };
  const contrast = (el, o) => {
    const cs = getComputedStyle(el); const isSvg = el instanceof SVGElement;
    let fg = rgba(isSvg ? cs.fill : cs.color); const bg = bgOf(el); const a = fg[3] * o * (isSvg ? +cs.fillOpacity || 1 : 1);
    fg = [0, 1, 2].map(i => fg[i] * a + bg[i] * (1 - a));
    const L1 = lum(fg), L2 = lum(bg); return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
  };

  /* ---------- text boxes ---------- */
  const texts = []; const seenSvg = new Set();
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: n => n.textContent.trim() ? 1 : 2 });
  for (let n; (n = tw.nextNode());) {
    const el = n.parentElement; if (!el || el.closest('script,style,title,desc,defs,noscript') || ignored(el)) continue;
    const o = opacityOf(el); if (o < 0.05) continue;
    const cs = getComputedStyle(el); const size = parseFloat(cs.fontSize);
    if (el instanceof SVGElement) {
      const host = el.closest('text'); if (!host || seenSvg.has(host)) continue; seenSvg.add(host);
      const b = host.getBoundingClientRect(); if (b.width < 1 || !inView(b)) continue;
      texts.push({ el: host, text: host.textContent.trim().slice(0, 40), x: b.left, y: b.top, w: b.width, h: b.height, size: size * (host.getScreenCTM()?.a || 1), o, family: cs.fontFamily.split(',')[0].replace(/"/g, '') });
    } else {
      const rg = document.createRange(); rg.selectNodeContents(n);
      [...rg.getClientRects()].forEach((b, i) => {
        if (b.width < 1 || b.height < 1 || !inView(b)) return;
        texts.push({ el, text: n.textContent.trim().slice(0, 40), x: b.left, y: b.top, w: b.width, h: b.height, size, o, family: cs.fontFamily.split(',')[0].replace(/"/g, ''), line: i });
      });
    }
  }

  /* ---------- text on text ---------- */
  const inter = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const textOverlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j]; if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
    const ar = inter(a, b); if (ar > 0.12 * Math.min(a.w * a.h, b.w * b.h)) textOverlaps.push([a.text, b.text]);
  }

  /* ---------- sampled geometry ----------
     Points along a drawn element in client px, about every 1.5 px of screen length (getTotalLength ignores pathLength
     in Chrome, so long leaders measure at their true length). Used for strokes, leaders and voids. */
  const sampled = new Map();
  const pts = g => {
    if (sampled.has(g)) return sampled.get(g);
    const out = []; const m = g.getScreenCTM(); let L = 0;
    try { L = m && typeof g.getTotalLength === 'function' ? g.getTotalLength() : 0; } catch { L = 0; }
    if (L > 0) {
      const n = Math.min(4000, Math.max(1, Math.ceil(L * Math.hypot(m.a, m.b) / 1.5)));
      for (let i = 0; i <= n; i++) { const p = g.getPointAtLength(L * i / n); const q = new DOMPoint(p.x, p.y).matrixTransform(m); out.push([q.x, q.y]); }
    }
    sampled.set(g, out); return out;
  };

  /* ---------- visible strokes and fills ---------- */
  const geo = [...document.querySelectorAll('svg path, svg line, svg polyline, svg polygon, svg circle, svg ellipse, svg rect')].filter(g => {
    if (ignored(g) || g.closest('defs,clipPath,mask,pattern,marker,symbol')) return false;
    const cs = getComputedStyle(g); if (cs.stroke === 'none' || +cs.strokeOpacity === 0 || parseFloat(cs.strokeWidth) === 0) return false;
    const b = g.getBoundingClientRect(); if (b.width + b.height === 0) return false;
    return opacityOf(g) > 0.08 && inView(b);
  });
  const fills = [...document.querySelectorAll('svg path, svg polygon, svg circle, svg ellipse, svg rect')].filter(g => {
    if (ignored(g) || g.closest('defs,clipPath,mask,pattern,marker,symbol')) return false;
    const cs = getComputedStyle(g); if (cs.fill === 'none' || rgba(cs.fill)[3] === 0) return false;
    const b = g.getBoundingClientRect(); if (b.width < 1 || b.height < 1 || !inView(b) || page(b)) return false;
    return +cs.fillOpacity * opacityOf(g) > 0.15;
  });
  const boxOf = (t, pad = 0) => ({ x: t.x + 1 - pad, y: t.y + t.h * 0.2 - pad, w: t.w - 2 + 2 * pad, h: t.h * 0.6 + 2 * pad });
  const overlapsBox = (gb, box) => !(gb.right < box.x || gb.left > box.x + box.w || gb.bottom < box.y || gb.top > box.y + box.h);

  /* ---------- text on drawn strokes ----------
     Each stroke is sampled along its length, so a line that clips a label between grid points is still caught. */
  const textOnStrokes = [];
  for (const t of texts) {
    const box = boxOf(t); if (box.w <= 0) continue;
    const hits = new Set();
    for (const g of geo) {
      if (g.closest('text') || t.el.contains(g)) continue;
      if (!overlapsBox(g.getBoundingClientRect(), box)) continue;
      if (pts(g).some(([x, y]) => x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h)) hits.add(g.id || g.getAttribute('class') || g.tagName);
    }
    if (hits.size) textOnStrokes.push({ text: t.text, crosses: [...hits].slice(0, 4) });
  }

  /* ---------- text on fills ----------
     A label over a visible fill (fill-opacity times opacity above 0.15), sampled as a grid over the label with isPointInFill.
     A shape that is a sibling of an SVG label and covers it is that label's own background, so it is not counted. */
  const ownBackground = (t, g) => {
    if (!(t.el instanceof SVGElement) || g.parentElement !== t.el.parentElement) return false;
    const gb = g.getBoundingClientRect();
    return gb.left <= t.x && gb.right >= t.x + t.w && gb.top <= t.y && gb.bottom >= t.y + t.h;
  };
  const textOnFills = [];
  for (const t of texts) {
    const box = boxOf(t); if (box.w <= 0) continue;
    const nx = Math.min(60, Math.max(2, Math.ceil(box.w / 4))), ny = Math.min(8, Math.max(2, Math.ceil(box.h / 3)));
    const hits = new Set();
    for (const g of fills) {
      if (g.closest('text') || t.el.contains(g)) continue;
      if (!overlapsBox(g.getBoundingClientRect(), box) || ownBackground(t, g)) continue;
      const m = g.getScreenCTM(); if (!m) continue; const inv = m.inverse();
      let hit = false;
      for (let ix = 0; ix <= nx && !hit; ix++) for (let iy = 0; iy <= ny && !hit; iy++) {
        if (g.isPointInFill(new DOMPoint(box.x + box.w * ix / nx, box.y + box.h * iy / ny).matrixTransform(inv))) hit = true;
      }
      if (hit) hits.add(g.id || g.getAttribute('class') || g.tagName);
    }
    if (hits.size) textOnFills.push({ text: t.text, over: [...hits].slice(0, 4) });
  }

  /* ---------- near-miss alignment ---------- */
  const nearPairs = (vals, lo = 0.75, hi = 6) => {
    const u = [...new Set(vals.map(v => Math.round(v * 2) / 2))].sort((a, b) => a - b); const out = [];
    for (let i = 0; i < u.length; i++) for (let j = i + 1; j < u.length && u[j] - u[i] < hi; j++) if (u[j] - u[i] >= lo) out.push([u[i], u[j]]);
    return out;
  };
  const firstLines = texts.filter(t => !t.line && !(t.el instanceof SVGElement) && getComputedStyle(t.el).textAlign !== 'center');
  const leftEdges = firstLines.map(t => t.x);
  const blocks = [...document.querySelectorAll('[data-region], input, button, select, svg:not(svg svg)')].filter(e => opacityOf(e) > 0.05 && inView(e.getBoundingClientRect()));
  const bRects = blocks.map(e => { const b = e.getBoundingClientRect(); return { name: e.dataset.region || e.id || e.tagName.toLowerCase(), l: b.left, r: b.right, t: b.top, b: b.bottom }; });
  const regionRects = bRects.filter((_, i) => blocks[i].dataset.region);
  const nearMisses = {
    textLeft: nearPairs(leftEdges).length,
    textLeftPairs: nearPairs(leftEdges).slice(0, 8),
    blockLeft: nearPairs(bRects.map(b => b.l)).length,
    blockRight: nearPairs(bRects.map(b => b.r)).length,
    blockTop: nearPairs(bRects.map(b => b.t)).length,
    blockBottom: nearPairs(bRects.map(b => b.b)).length,
    regionPairs: [['l', 'left'], ['r', 'right'], ['t', 'top'], ['b', 'bottom']].flatMap(([k, lab]) => nearPairs(regionRects.map(r => r[k])).map(p => `${lab} ${p[0]}/${p[1]}`)),
  };

  /* ---------- declared grid ----------
     Every [data-region] edge and every first-line text left edge, against the lines the page declares. A lone
     viewport-sized container is skipped (it is not content). Distances: 0.75 px or less is on the line; 0.75 to 12 px
     is "near" (hand placement); beyond 12 px is "far" (a different column or a missed line). */
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none';
  document.body.appendChild(probe);
  const lenPx = (tok, axis) => { // one CSS length on one axis, in px; NaN when the browser rejects it
    const p = axis === 'x' ? 'left' : 'top';
    let s = String(tok).trim(); if (!s) return NaN;
    if (/^-?\d*\.?\d+$/.test(s)) s += 'px';
    probe.style[p] = ''; probe.style[p] = s;
    return probe.style[p] === '' ? NaN : probe.getBoundingClientRect()[p];
  };
  const listOf = s => { const out = []; let d = 0, cur = ''; for (const ch of String(s)) { if (ch === '(') d++; else if (ch === ')') d--; if (ch === ',' && d === 0) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out.map(x => x.trim()).filter(Boolean); };
  const readLines = (vals, axis) => vals.map(v => typeof v === 'number' ? v : lenPx(v, axis)).filter(Number.isFinite);
  const declare = axis => {
    const bench = window.BENCH_GRID && window.BENCH_GRID[axis];
    if (bench && (typeof bench === 'string' || bench.length)) return { source: 'BENCH_GRID', lines: readLines(typeof bench === 'string' ? listOf(bench) : bench, axis) };
    const attr = 'grid' + axis.toUpperCase();
    for (const el of [document.body, document.documentElement]) if (el && el.dataset[attr]) return { source: `data-grid-${axis} on ${el.tagName.toLowerCase()}`, lines: readLines(listOf(el.dataset[attr]), axis) };
    const css = getComputedStyle(document.documentElement).getPropertyValue('--grid-' + axis).trim();
    if (css) return { source: '--grid-' + axis, lines: readLines(listOf(css), axis) };
    return null;
  };
  const dx = declare('x'), dy = declare('y');
  const LINES = { x: dx && dx.lines.length ? dx.lines : null, y: dy && dy.lines.length ? dy.lines : null };
  let grid = null, offGrid = null;
  if (LINES.x || LINES.y) {
    const near = [], far = []; let checked = 0;
    const check = (name, edge, v, axis) => {
      const ls = LINES[axis]; if (!ls) return;
      checked++;
      let d = Infinity, at = null; for (const l of ls) if (Math.abs(v - l) < d) { d = Math.abs(v - l); at = l; }
      if (d <= 0.75) return;
      (d <= 12 ? near : far).push({ name, edge, at: r1(v), line: r1(at), off: r1(d) });
    };
    for (const e of document.querySelectorAll('[data-region]')) {
      const b = e.getBoundingClientRect();
      if (!(b.width > 0 && b.height > 0) || !inView(b) || page(b) || ignored(e) || opacityOf(e) <= 0.05) continue;
      const nm = e.dataset.region;
      check(nm, 'left', b.left, 'x'); check(nm, 'right', b.right, 'x');
      check(nm, 'top', b.top, 'y'); check(nm, 'bottom', b.bottom, 'y');
    }
    for (const t of firstLines) check(t.text, 'text-left', t.x, 'x');
    grid = {
      source: { x: LINES.x ? dx.source : null, y: LINES.y ? dy.source : null },
      x: LINES.x ? LINES.x.map(r1) : null, y: LINES.y ? LINES.y.map(r1) : null,
      checked, nearCount: near.length, farCount: far.length, near: near.slice(0, 16), far: far.slice(0, 16),
    };
    offGrid = near.length + far.length;
  }
  probe.remove();

  /* ---------- leaders ----------
     Connectors marked class="leader" or data-leader. Length is the sampled screen length. A leader crosses a figure
     when, walking its samples, it moves in or out of any [data-outline] of that [data-figure] (isPointInFill). */
  const leaderMarks = [...document.querySelectorAll('.leader, [data-leader]')];
  let leaders = null;
  if (leaderMarks.length) {
    const figs = [...document.querySelectorAll('[data-figure]')].filter(f => opacityOf(f) > 0.05);
    const outlines = [];
    for (const f of figs) {
      const own = f.hasAttribute('data-outline') ? [f] : [...f.querySelectorAll('[data-outline]')];
      for (const o of own) {
        const geos = o instanceof SVGGeometryElement ? [o] : [...o.querySelectorAll('path, polygon, circle, ellipse, rect')];
        for (const g of geos) if (g instanceof SVGGeometryElement && !hidden(g)) outlines.push({ fig: f.id || 'figure', el: g });
      }
    }
    const leaderEls = [...new Set(leaderMarks.flatMap(e => e instanceof SVGGeometryElement ? [e] : [...e.querySelectorAll('path, line, polyline')]))]
      .filter(g => !ignored(g) && opacityOf(g) > 0.05 && overlapsBox(g.getBoundingClientRect(), { x: 0, y: 0, w: vw, h: vh }) && (() => { const b = g.getBoundingClientRect(); return b.width + b.height > 0; })());
    const rows = leaderEls.map((g, i) => {
      const P = pts(g); let len = 0;
      for (let k = 1; k < P.length; k++) len += Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]);
      const crosses = new Set();
      for (const o of outlines) {
        const m = o.el.getScreenCTM(); if (!m) continue; const inv = m.inverse();
        let prev = null, flips = 0;
        for (const [x, y] of P) { const inside = o.el.isPointInFill(new DOMPoint(x, y).matrixTransform(inv)); if (prev !== null && inside !== prev) flips++; prev = inside; }
        if (flips) crosses.add(o.fig);
      }
      const name = `${g.getAttribute('data-leader') || (g.getAttribute('class') || '').split(' ')[0] || g.tagName}#${i}`;
      const ends = P.length ? [[r1(P[0][0]), r1(P[0][1])], [r1(P[P.length - 1][0]), r1(P[P.length - 1][1])]] : null;
      return { name, len: r1(len), ends, figures: [...crosses] };
    });
    const crossing = rows.filter(r => r.figures.length);
    leaders = {
      count: rows.length,
      maxLength: rows.length ? r1(Math.max(...rows.map(r => r.len))) : 0,
      figures: figs.length,
      crossOutline: figs.length ? crossing.length : null,
      crossing: crossing.slice(0, 12),
      longest: rows.slice().sort((a, b) => b.len - a.len).slice(0, 6),
    };
  }

  /* ---------- voids: empty horizontal bands of the content ----------
     Content is every text box, visible drawing and control. A 4 px cell grid marks what is drawn, and a band is a run
     of cell rows with nothing in them. Reported across the whole content frame and within each column (the frame cut
     at the declared x lines, or into thirds when none are declared), because a column can be empty while its neighbours
     are full: the brain's void under the figure is one column wide. Columns narrower than 15% of the frame are skipped. */
  const CELL = 4, NX = Math.ceil(vw / CELL), NY = Math.ceil(vh / CELL), occ = new Uint8Array(NX * NY);
  const mark = (x0, y0, x1, y1) => {
    for (let cy = Math.max(0, Math.floor(y0 / CELL)); cy <= Math.min(NY - 1, Math.floor(y1 / CELL)); cy++)
      for (let cx = Math.max(0, Math.floor(x0 / CELL)); cx <= Math.min(NX - 1, Math.floor(x1 / CELL)); cx++) occ[cy * NX + cx] = 1;
  };
  const content = [];
  const addBox = (l, t, r, b) => { content.push({ l, t, r, b }); mark(l, t, r, b); };
  texts.forEach(t => addBox(t.x, t.y, t.x + t.w, t.y + t.h));
  geo.forEach(g => {
    const pad = (parseFloat(getComputedStyle(g).strokeWidth) || 1) / 2 + 1, b = g.getBoundingClientRect();
    content.push({ l: b.left, t: b.top, r: b.right, b: b.bottom });
    pts(g).forEach(([x, y]) => mark(x - pad, y - pad, x + pad, y + pad));
  });
  fills.forEach(g => { const b = g.getBoundingClientRect(); addBox(b.left, b.top, b.right, b.bottom); });
  [...document.querySelectorAll('input, button, select, textarea')].filter(c => !ignored(c) && opacityOf(c) > 0.05).forEach(c => {
    const b = c.getBoundingClientRect(); if (b.width && b.height && inView(b)) addBox(b.left, b.top, b.right, b.bottom);
  });
  let voids = null;
  if (content.length) {
    const f = content.reduce((a, b) => ({ l: Math.min(a.l, b.l), t: Math.min(a.t, b.t), r: Math.max(a.r, b.r), b: Math.max(a.b, b.b) }), { l: Infinity, t: Infinity, r: -Infinity, b: -Infinity });
    const cf = { l: Math.max(0, f.l), t: Math.max(0, f.t), r: Math.min(vw, f.r), b: Math.min(vh, f.b) };
    const cellX0 = x => Math.max(0, Math.min(NX - 1, Math.floor(x / CELL)));
    const cellX1 = x => Math.max(cellX0(cf.l), Math.min(NX - 1, Math.ceil(x / CELL) - 1));
    const cy0 = Math.max(0, Math.floor(cf.t / CELL)), cy1 = Math.min(NY - 1, Math.ceil(cf.b / CELL) - 1);
    /* longest empty run of cell rows over cell columns x0..x1, in px. Only gaps with content above and below count:
       space above the first or below the last drawn row is a margin, not a void. */
    const bestRun = (x0, x1) => {
      let best = { px: 0, y0: cf.t, y1: cf.t }, start = -1, seen = false;
      for (let cy = cy0; cy <= cy1; cy++) {
        let empty = true;
        for (let cx = x0; empty && cx <= x1; cx++) if (occ[cy * NX + cx]) empty = false;
        if (empty) { if (seen && start < 0) start = cy; continue; }
        if (start >= 0) {
          const y0 = Math.max(cf.t, start * CELL), y1 = Math.min(cf.b, cy * CELL);
          if (y1 - y0 > best.px) best = { px: y1 - y0, y0, y1 };
          start = -1;
        }
        seen = true;
      }
      return best;
    };
    const W = cf.r - cf.l;
    const cuts = LINES.x ? [...new Set([cf.l, cf.r, ...LINES.x.filter(x => x > cf.l && x < cf.r)])].sort((a, b) => a - b)
      : [cf.l, cf.l + W / 3, cf.l + 2 * W / 3, cf.r];
    const columns = [];
    for (let i = 0; i + 1 < cuts.length; i++) {
      const x0 = cuts[i], x1 = cuts[i + 1]; if (x1 - x0 < 0.15 * W) continue;
      const run = bestRun(cellX0(x0), cellX1(x1));
      columns.push({ x0: r1(x0), x1: r1(x1), px: r1(run.px), y0: r1(run.y0), y1: r1(run.y1) });
    }
    const widest = columns.reduce((a, c) => c.px > a.px ? c : a, { px: 0, x0: cf.l, x1: cf.r, y0: cf.t, y1: cf.t });
    voids = { frame: [r1(cf.l), r1(cf.t), r1(cf.r), r1(cf.b)], fullWidth: r1(bestRun(cellX0(cf.l), cellX1(cf.r)).px), columns, largest: widest.px, at: widest };
  }

  /* ---------- frame: how content sits in the viewport ----------
     Drawn content (texts, visible drawing, controls) plus regions and blocks that are not viewport-sized containers.
     A viewport-sized overlay svg (empty, or the leader layer) used to pull every margin to zero. */
  const all = [...content, ...bRects.filter(b => !(b.r - b.l >= 0.9 * vw && b.b - b.t >= 0.9 * vh))];
  const L = Math.min(...all.map(a => a.l)), R = Math.max(...all.map(a => a.r)), T = Math.min(...all.map(a => a.t)), B = Math.max(...all.map(a => a.b));
  const frame = {
    margins: { left: r1(L), right: r1(vw - R), top: r1(T), bottom: r1(vh - B) },
    horizontalImbalance: r1(Math.abs(L - (vw - R))),
    coverage: r1((Math.min(R, vw) - Math.max(L, 0)) * (Math.min(B, vh) - Math.max(T, 0)) / (vw * vh) * 100) + '%',
    hScroll: document.documentElement.scrollWidth > vw + 1,
    vScroll: document.documentElement.scrollHeight > vh + 1,
    clippedText: texts.filter(t => t.x < -1 || t.x + t.w > vw + 1).map(t => t.text).slice(0, 6),
  };

  /* ---------- type ---------- */
  const sizes = texts.map(t => Math.round(t.size * 10) / 10);
  const low = texts.filter(t => !(t.el instanceof SVGElement && t.el.closest('[data-audit-dim]')) && !t.el.closest('[data-audit-dim]'))
    .map(t => ({ t, c: contrast(t.el, t.o) })).filter(({ t, c }) => c < (t.size >= 24 ? 3 : 4.5));
  const type = {
    smallestPx: r1(Math.min(...sizes)),
    distinctSizes: [...new Set(sizes.map(Math.round))].sort((a, b) => a - b),
    families: [...new Set(texts.map(t => t.family))],
    lowContrast: low.length, lowContrastSamples: low.slice(0, 6).map(({ t, c }) => `${t.text} (${c.toFixed(2)})`),
  };

  return {
    viewport: `${vw}x${vh}`, textCount: texts.length,
    textOverlaps: textOverlaps.length, textOverlapSamples: textOverlaps.slice(0, 8),
    textOnStrokes: textOnStrokes.length, textOnStrokeSamples: textOnStrokes.slice(0, 10),
    textOnFills: textOnFills.length, textOnFillSamples: textOnFills.slice(0, 10),
    nearMisses, regions: Object.fromEntries(regionRects.map(r => [r.name, [r1(r.l), r1(r.t), r1(r.r - r.l), r1(r.b - r.t)]])),
    grid, offGrid,
    leaders, voids,
    frame, type,
  };
})()
