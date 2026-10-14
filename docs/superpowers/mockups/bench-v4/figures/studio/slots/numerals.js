/* clearance search for the figure numerals (run in the bench page): for each numeral, every direction (15 deg) and radius
   (12..46 css px) is scored by how many sample points of its box touch a stroke, an engraved fill, a node or an earlier numeral.
   Returns { g: [{dir, radius, hits}] sorted best first } so several viewports can be combined. */
window.__numeralSearch = function () {
  const svg = document.getElementById('figsvg'), m = svg.getScreenCTM(), inv = m.inverse(), F = window.BenchFigures.brainGrays;
  const toUser = (x, y) => { const p = svg.createSVGPoint(); p.x = x; p.y = y; return p.matrixTransform(inv); };
  const toScr = (x, y) => { const p = svg.createSVGPoint(); p.x = x; p.y = y; return p.matrixTransform(m); };
  const strokes = [...svg.querySelectorAll('path.contour, path.mask, path.fine, path.projected, .circ-base')];
  const fills = [...svg.querySelectorAll('path.engraved')];
  const saved = strokes.map(p => [p.style.strokeWidth, p.style.vectorEffect]);
  const sw = 3.5 / m.a; strokes.forEach(p => { p.style.strokeWidth = sw + 'px'; p.style.vectorEffect = 'none'; });
  const nodes = [...svg.querySelectorAll('circle.node')].map(c => { const s = toScr(+c.getAttribute('cx'), +c.getAttribute('cy')); return [s.x, s.y, +c.getAttribute('r') * m.a + 5]; });
  const placed = [], out = {};
  for (const n of document.querySelectorAll('#numlayer .num')) {
    const g = n.dataset.g, a = F.anchors[g]; if (!a) continue;
    const c0 = toScr(a[0], a[1]), r = n.getBoundingClientRect(), hw = r.width / 2 + 2, hh = r.height / 2 + 2, cands = [];
    for (let dir = 0; dir < 360; dir += 15) for (let rad = 12; rad <= 46; rad += 2) {
      const cx = c0.x + Math.cos(dir * Math.PI / 180) * rad, cy = c0.y + Math.sin(dir * Math.PI / 180) * rad;
      let hits = 0;
      for (let i = 0; i <= 4; i++) for (let j = 0; j <= 3; j++) {
        const px = cx - hw + 2 * hw * i / 4, py = cy - hh + 2 * hh * j / 3, u = toUser(px, py);
        if (strokes.some(p => p.isPointInStroke(u))) hits++;
        if (fills.some(p => p.isPointInFill(u))) hits++;
        if (nodes.some(([x, y, rr]) => Math.hypot(px - x, py - y) < rr)) hits += 3;
        if (placed.some(([x, y, w, h]) => Math.abs(px - x) < w && Math.abs(py - y) < h)) hits += 3;
      }
      cands.push({ dir, radius: rad, hits, cx, cy });
    }
    cands.sort((p, q) => p.hits - q.hits || p.radius - q.radius);
    placed.push([cands[0].cx, cands[0].cy, hw + 2, hh + 2]);
    out[g] = cands.map(({ dir, radius, hits }) => ({ dir, radius, hits }));
  }
  strokes.forEach((p, i) => { p.style.strokeWidth = saved[i][0]; p.style.vectorEffect = saved[i][1]; });
  return out;
};
