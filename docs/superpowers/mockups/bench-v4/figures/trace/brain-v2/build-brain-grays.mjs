// Build BenchFigures.brainGrays v2.
//  cortex + sulci: Gray 727 (medial hemisphere) mirrored, affine-registered to Gray 720 (landmarks + ICP), then curve-fitted.
//  brainstem, cerebellum, interior: hand readings of Gray 720 (plate px), curve-fitted.
// usage: node build.mjs geom.json icp.json out.js [summary.json]
import fs from 'node:fs';
import { parsePath, flatten, fitPath } from 'file:///O:/Receptor%20Museum/atlas-app/docs/superpowers/mockups/tools/fitcurve.mjs';
import { load727, flatten as flat727 } from './parse727.mjs';

const [, , geomFile, icpFile, outFile, sumFile] = process.argv;
const G = JSON.parse(fs.readFileSync(geomFile, 'utf8'));
const T = JSON.parse(fs.readFileSync(icpFile, 'utf8')).T;
const MIRROR = 1017.5;
const reg = ([x, y]) => [T.a * (MIRROR - x) + T.c * y + T.e, T.b * (MIRROR - x) + T.d * y + T.f];
const f2 = v => +v.toFixed(2);

const polyD = (pts, closed) => 'M' + pts.map(p => `${f2(p[0])} ${f2(p[1])}`).join(' L') + (closed ? ' Z' : '');
const fit = (pts, closed, o = {}) => fitPath(polyD(pts, closed), { sigma: 1.2, error: 0.5, corner: 55, step: 1, precision: 1, closed, ...o }).d;
const ellPts = (e, n = 28) => Array.from({ length: n }, (_, i) => {
  const a = 2 * Math.PI * i / n, x = e.rx * Math.cos(a), y = e.ry * Math.sin(a), c = Math.cos(e.rot || 0), s = Math.sin(e.rot || 0);
  return [e.cx + x * c - y * s, e.cy + x * s + y * c];
});
// Catmull-Rom through waypoints as a cubic path (for routes)
function crPath(pts) {
  const n = pts.length, at = i => pts[Math.min(n - 1, Math.max(0, i))];
  let d = `M${f2(pts[0][0])} ${f2(pts[0][1])}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${f2(c1[0])} ${f2(c1[1])} ${f2(c2[0])} ${f2(c2[1])} ${f2(p2[0])} ${f2(p2[1])}`;
  }
  return d;
}

/* ---------- elements: {id, cls, kind, order, d} ---------- */
const E = [];
const add = (id, cls, kind, d, extra = {}) => E.push({ id, cls, kind, d, ...extra });

/* Gaussian smoothing of a closed polyline by arc-sample index (the 727 line is sampled at ~1 unit) */
function smoothClosed(pts, sigma) {
  const n = pts.length, R = Math.ceil(sigma * 3), w = [];
  for (let k = -R; k <= R; k++) w.push(Math.exp(-k * k / (2 * sigma * sigma)));
  const ws = w.reduce((a, b) => a + b, 0);
  return pts.map((_, i) => { let x = 0, y = 0; for (let k = -R; k <= R; k++) { const q = pts[(i + k + n) % n]; x += q[0] * w[k + R]; y += q[1] * w[k + R]; } return [x / ws, y / ws]; });
}

// 1. cortex silhouette (727 outline, registered)
const P727 = load727();
const byId = Object.fromEntries(P727.map(p => [p.id, p]));
const outlinePts = smoothClosed(byId.path9.subs.flatMap(s => flat727(s, 1.0)).map(reg), 4.0);
const silD = fit(outlinePts, true, { sigma: 2.2, error: 0.5 });
add('r-section', 'region section', 'section', silD);
add('r-cortex', 'region contour', 'contour', silD);

// 2. prefrontal region, clipped to the silhouette (anatomical approximation: frontal lobe in front of the central sulcus line)
add('r-pfc', 'region zone', 'zone', fit(G.PFC, true, { sigma: 2.0, error: 0.6 }), { clip: true });

// 3. cortical sulci: thin strokes from 727 (open), heavy tapered fills (closed); the interior arcs of 727 are not used
const SULCUS_STROKES = ['path11', 'path13', 'path15', 'path25', 'path27', 'path29', 'path31', 'path33', 'path35', 'path37', 'path39', 'path41', 'path43', 'path45', 'path47', 'path49', 'path51', 'path53', 'path55', 'path57', 'path59', 'path69', 'path71', 'path73', 'path111', 'path113', 'path115'];
const SULCUS_FILLS = ['path91', 'path93', 'path109', 'path117', 'path119', 'path121', 'path167', 'path169', 'path171', 'path173'];
const sulcusStrokes = [];
for (const id of SULCUS_STROKES) {
  const p = byId[id];
  const pts = p.subs.flatMap(s => flat727(s, 1.0)).map(reg);
  const d = fit(pts, false, { sigma: 0.9, error: 0.35 });
  add(`s-${id}`, 'region sulcus', 'sulcus', d);
}
for (const id of SULCUS_FILLS) {
  const p = byId[id];
  const pts = smoothClosed(p.subs.flatMap(s => flat727(s, 1.0)).map(reg), 1.2);
  const d = fit(pts, true, { sigma: 1.1, error: 0.4 });
  add(`f-${id}`, 'region sulcus heavy', 'heavy', d);
}

// 4. interior midline (720 hand readings)
add('r-cc', 'region', 'region', fit(G.CALLOSUM, true, { sigma: 1.6, error: 0.6 }));
add('r-septum', 'region', 'region', fit(G.SEPTUM, true, { sigma: 1.2, error: 0.5 }));
add('e-fornix', 'region', 'open', fit(G.FORNIX, false, { sigma: 1.2, error: 0.5 }));
add('r-3v', 'region', 'region', fit(G.THIRD_V, true, { sigma: 1.0, error: 0.4 }));
add('r-thal', 'region', 'region', fit(G.THALAMUS, true, { sigma: 1.6, error: 0.6 }));
add('r-hyp', 'region', 'region', fit(G.HYP, true, { sigma: 1.4, error: 0.5 }));
add('r-chiasm', 'region', 'region', fit(ellPts(G.CHIASM, 20), true, { sigma: 0.8, error: 0.35 }));
add('r-mb', 'region', 'region', fit(ellPts(G.MB, 16), true, { sigma: 0.8, error: 0.35 }));

// 5. brainstem and cerebellum: ground-filled occluders above the cortex layer
add('o-brainstem', 'region occluder', 'occluder', fit(G.BSTEM_OUT, true, { sigma: 1.6, error: 0.6 }));
add('l-pons-top', 'region inline', 'inline', fit(G.PONS_TOP, false, { sigma: 1.4, error: 0.5 }));
add('l-pons-right', 'region inline', 'inline', fit(G.PONS_RIGHT, false, { sigma: 1.4, error: 0.5 }));
add('o-cerebellum', 'region occluder', 'occluder', fit(G.CEREB_OUT, true, { sigma: 2.2, error: 0.7 }));
add('r-4v', 'region', 'region', fit(G.FOURTH_V, true, { sigma: 0.8, error: 0.35 }));
for (const k of ['ARBOR_A', 'ARBOR_B', 'ARBOR_C', 'ARBOR_D']) add(`f-${k.toLowerCase()}`, 'region arbor', 'arbor', fit(G[k], false, { sigma: 1.0, error: 0.45 }));

// 6. projected (off-midline) structures, dashed outlines
add('r-str', 'region projected', 'projected', fit(ellPts(G.PROJ.caudate, 24), true, { sigma: 0.8, error: 0.35 }));
add('r-nac', 'region projected', 'projected', fit(ellPts(G.PROJ.accumbens, 18), true, { sigma: 0.8, error: 0.35 }));
add('r-amy', 'region projected', 'projected', fit(ellPts(G.PROJ.amygdala, 22), true, { sigma: 0.8, error: 0.35 }));

// 7. source nuclei: small marks at the nuclei
const circD = (cx, cy, r) => { const k = 0.5523 * r; return `M${f2(cx - r)} ${f2(cy)} C${f2(cx - r)} ${f2(cy - k)} ${f2(cx - k)} ${f2(cy - r)} ${f2(cx)} ${f2(cy - r)} C${f2(cx + k)} ${f2(cy - r)} ${f2(cx + r)} ${f2(cy - k)} ${f2(cx + r)} ${f2(cy)} C${f2(cx + r)} ${f2(cy + k)} ${f2(cx + k)} ${f2(cy + r)} ${f2(cx)} ${f2(cy + r)} C${f2(cx - k)} ${f2(cy + r)} ${f2(cx - r)} ${f2(cy + k)} ${f2(cx - r)} ${f2(cy)} Z`; };
for (const [k, p] of Object.entries(G.NUC)) add(`r-${k}`, 'region nucleus', 'nucleus', circD(p[0], p[1], 3.2));

/* ---------- routes (calm curves through waypoints) ---------- */
const N = G.NUC, A = G.ANCH;
const ROUTES = {
  'lc-pfc': [N.lc, [270, 318], [246, 280], [222, 236], [184, 204], [132, 200], A.pfc],
  'sn-str': [N.sn, [298, 272], [256, 266], [214, 262], [A.str[0] + 22, A.str[1]], A.str],
  'vta-nac': [N.vta, [262, 300], [228, 292], [204, 282], A.nac],
  'raphe-amy': [N.raphe, [292, 392], [254, 380], [220, 366], A.amy],
  'tmn-hyp': [N.tmn, [254, 286], A.hyp],
};
const routeD = Object.fromEntries(Object.entries(ROUTES).map(([k, w]) => [k, fit(w.flatMap((p, i) => i === 0 ? [p] : [p]), false, { sigma: 1.5, error: 0.5 })]));

/* ---------- label slots: clearance search against every drawn stroke ---------- */
/* visible strokes only: a cortex stroke that lies under a ground-filled occluder (brainstem, cerebellum) is hidden, so it is not an obstacle */
const occPolys = E.filter(e => e.kind === 'occluder').map(e => parsePath(e.d).flatMap(s => flatten(s, 0.5)));
function inside(poly, x, y) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
const HIDDEN_KINDS = new Set(['section', 'contour', 'sulcus', 'heavy', 'region', 'open']);
const obstacles = [];
for (const e of E) {
  const pts = parsePath(e.d).flatMap(s => flatten(s, 0.7));
  if (e.kind === 'zone' || e.kind === 'section') continue;
  for (const p of pts) {
    if (HIDDEN_KINDS.has(e.kind) && e.id !== 'r-section' && occPolys.some(poly => inside(poly, p[0], p[1]))) continue;
    obstacles.push(p);
  }
}
for (const k of Object.keys(routeD)) for (const p of parsePath(routeD[k]).flatMap(s => flatten(s, 0.7))) obstacles.push(p);
const LABEL = { lc: 'LC', sn: 'SN', vta: 'VTA', raphe: 'Raphe', tmn: 'TMN' };
const H = 17, charW = 9.4;
function clearance(x0, y0, x1, y1) {
  let m = Infinity;
  for (const p of obstacles) {
    const dx = Math.max(x0 - p[0], 0, p[0] - x1), dy = Math.max(y0 - p[1], 0, p[1] - y1);
    const d = Math.hypot(dx, dy); if (d < m) m = d;
  }
  return m;
}
const placed = [];
function slot(nodeKey, side, avoid = null, maxGap = 40, maxDy = 26) {
  const n = N[nodeKey], W = LABEL[nodeKey].length * charW + 4;
  let best = null;
  for (let gap = 6; gap <= maxGap; gap += 1) for (let dy = -maxDy; dy <= maxDy; dy += 1) {
    const x0 = side === 'right' ? n[0] + gap : n[0] - gap - W, x1 = x0 + W;
    const y0 = n[1] + dy - H / 2, y1 = n[1] + dy + H / 2;
    if (x0 < 0 || x1 > 600 || y0 < 40 || y1 > 500) continue;
    if (avoid && Math.abs(avoid.at[1] - (n[1] + dy)) < H + 2 && Math.abs(avoid.at[0] - (side === 'right' ? x0 : x1)) < W + 6) continue;
    if (clearance(x0, y0, x1, y1) < 3.5) continue;
    if (placed.some(q => x0 < q[2] + 4 && x1 + 4 > q[0] && y0 < q[3] + 4 && y1 + 4 > q[1])) continue;
    const score = gap + 0.6 * Math.abs(dy);
    if (!best || score < best.score) best = { at: [+(side === 'right' ? x0 : x1).toFixed(1), +(n[1] + dy).toFixed(1)], side, score, gap };
  }
  return best ? { at: best.at, side, gap: best.gap } : null;
}
/* 2-D search: a label box (left edge at `at`, vertical centre at at[1]) anywhere within gap [gmin, gmax] of its node */
function rectDist(p, x0, y0, x1, y1) { const dx = Math.max(x0 - p[0], 0, p[0] - x1), dy = Math.max(y0 - p[1], 0, p[1] - y1); return Math.hypot(dx, dy); }
function slot2d(k, gmin, gmax) {
  const n = N[k], W = LABEL[k].length * charW + 4;
  let best = null;
  for (let x0 = n[0] - gmax - W; x0 <= n[0] + gmax; x0 += 1) for (let yc = n[1] - gmax; yc <= n[1] + gmax; yc += 1) {
    const x1 = x0 + W, y0 = yc - H / 2, y1 = yc + H / 2;
    if (x0 < 0 || x1 > 600 || y0 < 40 || y1 > 500) continue;
    const d = rectDist(n, x0, y0, x1, y1);
    if (d < gmin || d > gmax) continue;
    if (placed.some(q => x0 < q[2] + 4 && x1 + 4 > q[0] && y0 < q[3] + 4 && y1 + 4 > q[1])) continue;
    if (clearance(x0, y0, x1, y1) < 3.5) continue;
    const score = d + 0.05 * Math.hypot((x0 + x1) / 2 - n[0], yc - n[1]);
    if (!best || score < best.score) best = { at: [x0, yc], score, d };
  }
  if (best) placed.push([best.at[0], best.at[1] - H / 2, best.at[0] + W, best.at[1] + H / 2]);
  return best;
}
const labelSlots = {};
for (const k of Object.keys(LABEL)) {
  const st = slot2d(k, 8, 28);
  const hv = slot2d(k, 8, 40);
  labelSlots[k] = { at: st ? [+st.at[0].toFixed(1), +st.at[1].toFixed(1)] : null, side: 'right', gap: st ? +st.d.toFixed(1) : null,
    hover: hv ? { at: [+hv.at[0].toFixed(1), +hv.at[1].toFixed(1)], side: 'right', gap: +hv.d.toFixed(1) } : null, label: LABEL[k] };
}
/* ---------- write the component ---------- */
const anchors = { pfc: A.pfc, str: A.str, nac: A.nac, hyp: A.hyp, amy: A.amy, lc: N.lc, sn: N.sn, vta: N.vta, raphe: N.raphe, tmn: N.tmn };
const bbox = (() => {
  const pts = obstacles;
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  return [Math.floor(Math.min(...xs)) - 4, Math.floor(Math.min(...ys)) - 4, Math.ceil(Math.max(...xs)) - Math.floor(Math.min(...xs)) + 8, Math.ceil(Math.max(...ys)) - Math.floor(Math.min(...ys)) + 8];
})();
const summary = { elements: E.length, routes: Object.keys(routeD), labelSlots, anchors, bbox, obstacles: obstacles.length };
fs.writeFileSync(sumFile || (outFile + '.summary.json'), JSON.stringify({ ...summary, E: E.map(e => ({ id: e.id, kind: e.kind, d: e.d })), routeD, ROUTES }));
console.log(JSON.stringify({ elements: E.length, bbox, labelSlots, anchors }));
fs.writeFileSync(outFile + '.elements.json', JSON.stringify({ E, routeD, anchors, labelSlots, bbox }));
