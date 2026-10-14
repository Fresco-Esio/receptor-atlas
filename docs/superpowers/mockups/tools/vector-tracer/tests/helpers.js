/* Test helpers, installed into the page by build-steps.mjs (plain script; defines window.H and window.RESULTS).
   Coordinates given to H.* are DOCUMENT coordinates; they are converted with VT.toClient, and each event is
   dispatched on the element that is actually under that point (elementFromPoint), as a real pointer would be.
   Events are synthetic PointerEvent / KeyboardEvent objects: shoot.mjs only runs JS steps, so trusted CDP input
   is not reachable from here. The app hit-tests by geometry and never relies on the event target. */
window.RESULTS = window.RESULTS || [];
window.H = (() => {
  const svgEl = () => document.getElementById('svg');
  const at = (x, y) => document.elementFromPoint(x, y) || svgEl();
  const pe = (type, x, y, o = {}) => new PointerEvent(type, {
    clientX: x, clientY: y, screenX: x, screenY: y, bubbles: true, cancelable: true, composed: true,
    pointerId: 1, pointerType: 'mouse', isPrimary: true,
    button: o.button ?? 0, buttons: o.buttons ?? 0,
    altKey: !!o.alt, shiftKey: !!o.shift, ctrlKey: !!o.ctrl, metaKey: false,
  });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const cl = (x, y) => VT.toClient(x, y);
  const api = {
    sleep,
    J: v => JSON.stringify(v),
    close: (a, b, t = 0.05) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= t,
    nodesOf: s => s.subs.flatMap(u => u.nodes),
    /* set an inspector field (by its data-f name) and fire change, as the user would */
    setField(f, value) {
      const el = document.querySelector(`#inspector [data-f="${f}"]`);
      if (!el) throw new Error('no inspector field ' + f);
      if (el.type === 'checkbox') el.checked = !!value; else el.value = String(value);
      el.dispatchEvent(new Event('change', { bubbles: true }));
    },
    async fixture() { return (await fetch('tests/fixtures/ring.png', { cache: 'no-store' })).blob(); },
    pd(x, y, o = {}) { const [cx, cy] = cl(x, y); at(cx, cy).dispatchEvent(pe('pointerdown', cx, cy, { ...o, buttons: 1 })); },
    pm(x, y, o = {}) { const [cx, cy] = cl(x, y); at(cx, cy).dispatchEvent(pe('pointermove', cx, cy, o)); },
    pu(x, y, o = {}) { const [cx, cy] = cl(x, y); at(cx, cy).dispatchEvent(pe('pointerup', cx, cy, { ...o, buttons: 0 })); },
    async drag(a, b, o = {}) {
      api.pd(a[0], a[1], o);
      const n = o.steps || 10;
      for (let k = 1; k <= n; k++) {
        await sleep(4);
        api.pm(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, { ...o, buttons: 1 });
      }
      api.pu(b[0], b[1], o);
      await sleep(20);
    },
    async click(x, y, o = {}) { api.pd(x, y, o); await sleep(5); api.pu(x, y, o); await sleep(30); },
    async dbl(x, y, o = {}) { await api.click(x, y, o); await sleep(40); await api.click(x, y, o); await sleep(30); },
    async key(k, o = {}) {
      const t = document.activeElement && document.activeElement !== document.body ? document.activeElement : document.body;
      const init = { key: k, bubbles: true, cancelable: true, ctrlKey: !!o.ctrl, shiftKey: !!o.shift, altKey: !!o.alt, metaKey: !!o.meta };
      t.dispatchEvent(new KeyboardEvent('keydown', init));
      t.dispatchEvent(new KeyboardEvent('keyup', init));
      await sleep(30);
    },
    /* a path drawn with the pen: each point is [x, y], or [x, y, dragX, dragY] for a smooth node;
       closeOnFirst clicks the first point again to close the path */
    async penPath(points, closeOnFirst = false) {
      for (const p of points) {
        if (p.length === 4) { api.pd(p[0], p[1]); await sleep(5); api.pm(p[2], p[3], { buttons: 1 }); await sleep(5); api.pu(p[2], p[3]); }
        else { api.pd(p[0], p[1]); await sleep(5); api.pu(p[0], p[1]); }
        await sleep(40);
      }
      if (closeOnFirst) await api.click(points[0][0], points[0][1]);
    },
    shape(i) { return VT.dump().layers.flatMap(L => L.shapes)[i]; },
    shapes() { return VT.dump().layers.flatMap(L => L.shapes); },
    nodeCount(s) { return s.subs.reduce((a, u) => a + u.nodes.length, 0); },
    /* a clean document; 1 unit = 1 CSS px, origin at the top-left of the canvas */
    reset() {
      VT.setTool('select');
      VT.loadDocument(JSON.stringify({ name: 'test', layers: [{ id: 'L1', name: 'Layer 1', visible: true, locked: false, shapes: [] }], refs: [] }));
      const r = document.getElementById('svg').getBoundingClientRect();
      VT.setView(0, 0, r.width, r.height);
    },
    check(name, ok, detail) { window.RESULTS.push({ name, ok: !!ok, detail: detail === undefined ? '' : String(detail).slice(0, 400) }); },
    /* one scenario; a thrown error becomes a failed check so the rest still runs */
    async scenario(name, fn) {
      try { await fn(); } catch (e) { api.check(name + ': threw', false, e && e.stack ? e.stack : String(e)); }
    },
  };
  return api;
})();
