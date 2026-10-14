/* Layout metrics for the medication bench prototype. Paste into the page (or run via the
   browser tool) after arrival settles; returns one JSON object. Same harness before and after
   every pass, so the numbers are comparable. */
(async () => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const wait = ms => new Promise(r => setTimeout(r, ms));

  /* oklch()/rgb() -> relative luminance, for WCAG contrast */
  const toLin = c => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  function parse(col) {
    const probe = document.createElement('canvas').getContext('2d');
    probe.fillStyle = '#000'; probe.fillStyle = col;
    const c = document.createElement('canvas'); c.width = c.height = 1;
    const x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = x.getImageData(0, 0, 1, 1).data; return { r: r / 255, g: g / 255, b: b / 255, a: a / 255 };
  }
  const lum = c => 0.2126 * toLin(c.r) + 0.7152 * toLin(c.g) + 0.0722 * toLin(c.b);
  const bg = parse(getComputedStyle(document.body).backgroundColor);
  function contrast(el, prop = 'color') {
    const cs = getComputedStyle(el);
    let fg = parse(prop === 'fill' ? cs.fill : cs.color);
    const op = [...(function* up(e) { while (e && e.nodeType === 1) { yield +getComputedStyle(e).opacity; e = e.parentElement || e.parentNode } })(el)].reduce((a, b) => a * b, 1) * fg.a;
    fg = { r: fg.r * op + bg.r * (1 - op), g: fg.g * op + bg.g * (1 - op), b: fg.b * op + bg.b * (1 - op) };
    const L1 = lum(fg), L2 = lum(bg); return +((Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05)).toFixed(2);
  }
  const px = el => +parseFloat(getComputedStyle(el).fontSize).toFixed(1);
  const renderedPx = el => { const b = el.getBBox ? el.getBoundingClientRect() : null; return b ? +b.height.toFixed(1) : px(el) };
  const sample = (sel, prop) => { const e = $$(sel).filter(e => e.getClientRects().length); if (!e.length) return null;
    const cs = e.map(x => contrast(x, prop)); return { n: e.length, minContrast: Math.min(...cs), px: px(e[0]) } };

  const area = el => { if (!el) return 0; const r = el.getBoundingClientRect(); return r.width * r.height };
  const vp = innerWidth * innerHeight;

  /* leaders crossing the brain outline: sample each leader and count points inside the outline path */
  function leaderCrossings() {
    const out = $('#brain-outline path'); if (!out || !$('#leaders')) return null;
    const svg = $('#brain'), m = svg.getScreenCTM().inverse(); let hits = 0, total = 0;
    $$('#leaders .leader').forEach(p => { const L = p.getTotalLength(); const st = $('#stage').getBoundingClientRect();
      for (let i = 12; i < 40; i++) { const q = p.getPointAtLength(L * i / 40); const pt = new DOMPoint(q.x + st.left, q.y + st.top).matrixTransform(m);
        total++; if (out.isPointInFill(new DOMPoint(pt.x, pt.y))) hits++ } });
    return total ? +(hits / total).toFixed(2) : 0;
  }

  /* time ticks: where each label sits vs where log scale puts it */
  function tickError() {
    const t = $$('.track .ticks span'); if (!t.length) return null;
    const rail = $('.track input').getBoundingClientRect(); const want = { '1 hour': 0, '1 day': Math.log10(24) / Math.log10(1344), '1 week': Math.log10(168) / Math.log10(1344), '8 weeks': 1 };
    return Math.max(...t.map(s => { const r = s.getBoundingClientRect(); const anchor = s.textContent === '1 hour' ? r.left : s.textContent === '8 weeks' ? r.right : r.left + r.width / 2;
      return Math.abs((anchor - rail.left) / rail.width - (want[s.textContent] ?? 0)) })).toFixed(3) * 1;
  }

  const focusable = sel => $$(sel).filter(e => e.tabIndex >= 0).length + '/' + $$(sel).length;

  const res = {
    viewport: innerWidth + 'x' + innerHeight,
    hScroll: document.documentElement.scrollWidth > innerWidth,
    vScroll: document.documentElement.scrollHeight > innerHeight,
    share: { brain: +(area($('#brain')) / vp).toFixed(3), rose: +(area($('#rose svg')) / vp).toFixed(3), key: +(area($('#key')) / vp).toFixed(3) },
    contrast: {
      symptom: sample('#key .sym:not(.off) .nm'), via: sample('#key .sym:not(.off) .via'), region: sample('#key .rgn'),
      roseLabel: sample('.axis-label', 'fill'), ringTick: sample('.ring-tick', 'fill'), brainLabel: sample('#brain .src', 'fill'),
      ticks: sample('.ticks span'), keynote: sample('.keynote span'), caption: sample('#caption, #detail')
    },
    leaderInsideBrain: leaderCrossings(),
    tickError: tickError(),
    keyboard: { petals: focusable('.petal-g'), symptoms: focusable('.sym'), sliders: focusable('input[type=range]') },
    aria: { doseText: $('#dose').getAttribute('aria-valuetext'), timeText: $('#time').getAttribute('aria-valuetext'), captionLive: $('#caption, #detail')?.getAttribute('aria-live') ?? null },
    defaultCaption: ($('#caption, #detail')?.textContent || '').trim().slice(0, 90),
    focusable: { roseLabels: focusable('.axis-label.engaged'), symptomsVisible: focusable('#key .sym:not(.off):not(.gone)') },
    viaVisibleAtRest: $$('#key .sym:not(.off) .via').filter(v => +getComputedStyle(v).opacity > .5 && v.getClientRects().length).length,
    compare: !!$('#pin, [data-pin], .ghost'),
    reducedMotionPath: /matchMedia\('\(prefers-reduced-motion: reduce\)'\)/.test(document.documentElement.innerHTML) && /reduce\)\{?[^]*?arrive/.test(document.documentElement.innerHTML),
  };
  return res;
})()
