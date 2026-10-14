// Find a clear direction and radius for each region numeral (nodes = figure anchors), against visible strokes and routes.
import fs from 'node:fs';
import { parsePath, flatten } from 'file:///O:/Receptor%20Museum/atlas-app/docs/superpowers/mockups/tools/fitcurve.mjs';
const B = JSON.parse(fs.readFileSync('out/brain-v2.elements.json', 'utf8'));
const occ = B.E.filter(e => e.kind === 'occluder').map(e => parsePath(e.d).flatMap(s => flatten(s, 0.5)));
function inside(poly, x, y) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
const obs = [];
for (const e of B.E) {
  if (e.kind === 'zone' || e.kind === 'section') continue;
  for (const p of parsePath(e.d).flatMap(s => flatten(s, 0.6))) {
    if (['contour', 'sulcus', 'heavy', 'region', 'open'].includes(e.kind) && occ.some(q => inside(q, p[0], p[1]))) continue;
    obs.push(p);
  }
}
for (const k of Object.keys(B.routeD)) for (const p of parsePath(B.routeD[k]).flatMap(s => flatten(s, 0.6))) obs.push(p);
const clearance = (x0, y0, x1, y1) => { let m = Infinity; for (const p of obs) { const dx = Math.max(x0 - p[0], 0, p[0] - x1), dy = Math.max(y0 - p[1], 0, p[1] - y1); const d = Math.hypot(dx, dy); if (d < m) m = d; } return m; };
// source label boxes (static, plate units, W = chars*9.4+4, H = 17) as obstacles
for (const [t, at] of [['LC', [265.2, 356]], ['SN', [302.2, 309]], ['VTA', [246, 332]], ['Raphe', [276, 470]], ['TMN', [198.8, 305]]]) { const W = t.length * 9.4 + 4; for (let x = at[0]; x <= at[0] + W; x += 1) { obs.push([x, at[1] - 8.5]); obs.push([x, at[1] + 8.5]); } for (let y = at[1] - 8.5; y <= at[1] + 8.5; y += 1) { obs.push([at[0], y]); obs.push([at[0] + W, y]); } }
const NUM = { pfc: [B.anchors.pfc], str: [B.anchors.str], nac: [B.anchors.nac], hyp: [B.anchors.hyp], amy: [B.anchors.amy] };
const W = 9, H = 14; // numeral box in plate units at ~1 css px per unit
for (const [k, [a]] of Object.entries(NUM)) {
  const res = [];
  for (let deg = 0; deg < 360; deg += 15) for (const r of [12, 14, 16, 18, 20]) {
    const rad = deg * Math.PI / 180, cx = a[0] + Math.cos(rad) * r, cy = a[1] + Math.sin(rad) * r;
    const c = clearance(cx - W / 2, cy - H / 2, cx + W / 2, cy + H / 2);
    res.push({ deg, r, c: +c.toFixed(2) });
  }
  res.sort((p, q) => q.c - p.c || p.r - q.r);
  console.log(k, JSON.stringify(a), 'best', JSON.stringify(res.slice(0, 4)));
}
