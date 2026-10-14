#!/usr/bin/env node
/* Refit a noisy path (a raster trace, a hand-placed polyline, a Catmull-Rom chain through hundreds of points)
   as the FEWEST smooth cubic Béziers within a tolerance, the way an illustrator would draw it: long, calm curves,
   G1-continuous everywhere except at real corners. Philip Schneider's algorithm (Graphics Gems, 1990), with
   corner detection and Gaussian pre-smoothing that never rounds a detected corner.

   CLI
     node fitcurve.mjs --d "M10 10 C ... Z" [--sigma 1.5] [--error 0.8] [--corner 55] [--step 1] [--precision 2]
     node fitcurve.mjs --in trace.json --key paths.outline [...]          (dot path into a JSON file)
     node fitcurve.mjs --in shapes.json --all paths [...]                 (refit every entry of an object; prints JSON)
   Units are the path's own units. --error is the max distance (units) a fitted curve may stray from the
   smoothed input; --sigma is the Gaussian smoothing radius in units (0 = none); --corner is the turning angle in
   degrees (measured over ~4 units of arc on each side) above which a point is kept as a sharp corner;
   --closed / --open override what the path says.

   Module
     import { fitPath, parsePath, flatten } from './fitcurve.mjs'
     fitPath(d, { sigma, error, corner, step, precision, closed }) -> { d, segments, corners, closed } */

/* ---------------- parsing and flattening ---------------- */
export function parsePath(d) {
  const toks = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g) || [];
  const subs = []; let cur = null, i = 0, cmd = null, x = 0, y = 0, sx = 0, sy = 0, lc = null, lq = null;
  const num = () => parseFloat(toks[i++]);
  const isNum = t => t !== undefined && !/^[a-zA-Z]$/.test(t);
  while (i < toks.length) {
    if (/^[a-zA-Z]$/.test(toks[i])) cmd = toks[i++];
    const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
    if (C === 'Z') { if (cur) { cur.closed = true; x = sx; y = sy; } cmd = null; lc = lq = null; continue; }
    if (C === 'A') throw new Error('fitcurve: arcs (A) are not supported; convert them first');
    if (!isNum(toks[i])) { i++; continue; }
    const ox = rel ? x : 0, oy = rel ? y : 0;
    if (C === 'M') { x = ox + num(); y = oy + num(); cur = { start: [x, y], segs: [], closed: false }; subs.push(cur); sx = x; sy = y; cmd = rel ? 'l' : 'L'; lc = lq = null; continue; }
    if (!cur) { cur = { start: [x, y], segs: [], closed: false }; subs.push(cur); }
    const p0 = [x, y];
    if (C === 'L') { x = ox + num(); y = oy + num(); cur.segs.push({ t: 'L', p: [p0, [x, y]] }); lc = lq = null; }
    else if (C === 'H') { x = (rel ? x : 0) + num(); cur.segs.push({ t: 'L', p: [p0, [x, y]] }); lc = lq = null; }
    else if (C === 'V') { y = (rel ? y : 0) + num(); cur.segs.push({ t: 'L', p: [p0, [x, y]] }); lc = lq = null; }
    else if (C === 'C') { const c1 = [ox + num(), oy + num()], c2 = [ox + num(), oy + num()]; x = ox + num(); y = oy + num(); cur.segs.push({ t: 'C', p: [p0, c1, c2, [x, y]] }); lc = c2; lq = null; }
    else if (C === 'S') { const c1 = lc ? [2 * x - lc[0], 2 * y - lc[1]] : p0; const c2 = [ox + num(), oy + num()]; x = ox + num(); y = oy + num(); cur.segs.push({ t: 'C', p: [p0, c1, c2, [x, y]] }); lc = c2; lq = null; }
    else if (C === 'Q') { const q = [ox + num(), oy + num()]; x = ox + num(); y = oy + num(); cur.segs.push({ t: 'C', p: [p0, [p0[0] + 2 / 3 * (q[0] - p0[0]), p0[1] + 2 / 3 * (q[1] - p0[1])], [x + 2 / 3 * (q[0] - x), y + 2 / 3 * (q[1] - y)], [x, y]] }); lq = q; lc = null; }
    else if (C === 'T') { const q = lq ? [2 * x - lq[0], 2 * y - lq[1]] : p0; x = ox + num(); y = oy + num(); cur.segs.push({ t: 'C', p: [p0, [p0[0] + 2 / 3 * (q[0] - p0[0]), p0[1] + 2 / 3 * (q[1] - p0[1])], [x + 2 / 3 * (q[0] - x), y + 2 / 3 * (q[1] - y)], [x, y]] }); lq = q; lc = null; }
    else i++;
  }
  return subs;
}
const bez = (p, t) => { const m = 1 - t; return [m * m * m * p[0][0] + 3 * m * m * t * p[1][0] + 3 * m * t * t * p[2][0] + t * t * t * p[3][0], m * m * m * p[0][1] + 3 * m * m * t * p[1][1] + 3 * m * t * t * p[2][1] + t * t * t * p[3][1]]; };
export function flatten(sub, step = 1) {
  const pts = [sub.start.slice()];
  for (const s of sub.segs) {
    if (s.t === 'L') { const [a, b] = s.p; const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 1; k <= n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    else { const p = s.p; const L = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) + Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]) + Math.hypot(p[3][0] - p[2][0], p[3][1] - p[2][1]); const n = Math.max(2, Math.ceil(L / step)); for (let k = 1; k <= n; k++) pts.push(bez(p, k / n)); }
  }
  if (sub.closed) { const a = pts[0], b = pts[pts.length - 1]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6) pts.pop(); }
  return pts;
}
function resample(pts, step, closed) {
  const P = closed ? [...pts, pts[0]] : pts; const out = [P[0]]; let carry = 0;
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!L) continue;
    let d = step - carry;
    while (d <= L) { out.push([a[0] + (b[0] - a[0]) * d / L, a[1] + (b[1] - a[1]) * d / L]); d += step; }
    carry = L - (d - step);
  }
  if (closed) { const a = out[0], b = out[out.length - 1]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < step * 0.5) out.pop(); }
  else { const last = P[P.length - 1], b = out[out.length - 1]; if (Math.hypot(last[0] - b[0], last[1] - b[1]) > step * 0.25) out.push(last.slice()); }
  return out;
}

/* ---------------- corners and smoothing ---------------- */
function findCorners(pts, closed, deg, span) {
  const n = pts.length, k = Math.max(2, span), out = [];
  const ang = i => { const a = pts[closed ? (i - k + n) % n : Math.max(0, i - k)], b = pts[i], c = pts[closed ? (i + k) % n : Math.min(n - 1, i + k)];
    const v1 = [b[0] - a[0], b[1] - a[1]], v2 = [c[0] - b[0], c[1] - b[1]]; const l1 = Math.hypot(...v1), l2 = Math.hypot(...v2); if (!l1 || !l2) return 0;
    return Math.acos(Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / (l1 * l2)))) * 180 / Math.PI; };
  const A = pts.map((_, i) => (!closed && (i < k || i > n - 1 - k)) ? 0 : ang(i));
  for (let i = 0; i < n; i++) {
    if (A[i] < deg) continue; let peak = true;
    for (let j = -k; j <= k && peak; j++) { if (!j) continue; const q = closed ? (i + j + n) % n : i + j; if (q < 0 || q >= n) continue; if (A[q] > A[i] || (A[q] === A[i] && j < 0)) peak = false; }
    if (peak) out.push(i);
  }
  return out;
}
function smoothRun(run, sigma, fixEnds) {
  if (!sigma || run.length < 5) return run;
  const R = Math.ceil(sigma * 3), w = []; let ws = 0; for (let k = -R; k <= R; k++) { const v = Math.exp(-k * k / (2 * sigma * sigma)); w.push(v); }
  const n = run.length;
  return run.map((p, i) => {
    if (fixEnds && (i === 0 || i === n - 1)) return p;
    let a = 0, b = 0, s = 0;
    for (let k = -R; k <= R; k++) { const j = i + k; if (j < 0 || j >= n) continue; a += run[j][0] * w[k + R]; b += run[j][1] * w[k + R]; s += w[k + R]; }
    return [a / s, b / s];
  });
}
function smoothClosed(pts, sigma) {
  if (!sigma) return pts; const n = pts.length, R = Math.ceil(sigma * 3), w = []; let ws = 0;
  for (let k = -R; k <= R; k++) { const v = Math.exp(-k * k / (2 * sigma * sigma)); w.push(v); ws += v; }
  return pts.map((_, i) => { let a = 0, b = 0; for (let k = -R; k <= R; k++) { const q = pts[(i + k + n) % n]; a += q[0] * w[k + R]; b += q[1] * w[k + R]; } return [a / ws, b / ws]; });
}

/* ---------------- Schneider fit ---------------- */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], add = (a, b) => [a[0] + b[0], a[1] + b[1]], mul = (a, s) => [a[0] * s, a[1] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1], len = a => Math.hypot(a[0], a[1]), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };
function chordParams(P, f, l) { const u = [0]; for (let i = f + 1; i <= l; i++) u.push(u[u.length - 1] + len(sub(P[i], P[i - 1]))); const T = u[u.length - 1] || 1; return u.map(v => v / T); }
function genBezier(P, f, l, u, t1, t2) {
  const p0 = P[f], p3 = P[l]; let C00 = 0, C01 = 0, C11 = 0, X0 = 0, X1 = 0;
  for (let i = 0; i < u.length; i++) {
    const t = u[i], m = 1 - t, b0 = m * m * m, b1 = 3 * m * m * t, b2 = 3 * m * t * t, b3 = t * t * t;
    const A1 = mul(t1, b1), A2 = mul(t2, b2);
    C00 += dot(A1, A1); C01 += dot(A1, A2); C11 += dot(A2, A2);
    const tmp = sub(P[f + i], add(mul(p0, b0 + b1), mul(p3, b2 + b3)));
    X0 += dot(A1, tmp); X1 += dot(A2, tmp);
  }
  const det = C00 * C11 - C01 * C01; let al = det ? (X0 * C11 - X1 * C01) / det : 0, ar = det ? (C00 * X1 - C01 * X0) / det : 0;
  const seg = len(sub(p3, p0)), eps = 1e-6 * seg;
  if (al < eps || ar < eps || al > seg * 2 || ar > seg * 2) { al = ar = seg / 3; }
  return [p0, add(p0, mul(t1, al)), add(p3, mul(t2, ar)), p3];
}
function newton(b, p, u) {
  const d1 = [mul(sub(b[1], b[0]), 3), mul(sub(b[2], b[1]), 3), mul(sub(b[3], b[2]), 3)], d2 = [mul(sub(d1[1], d1[0]), 2), mul(sub(d1[2], d1[1]), 2)];
  const q = bez(b, u), m = 1 - u, q1 = add(add(mul(d1[0], m * m), mul(d1[1], 2 * m * u)), mul(d1[2], u * u)), q2 = add(mul(d2[0], m), mul(d2[1], u));
  const num = dot(sub(q, p), q1), den = dot(q1, q1) + dot(sub(q, p), q2); return den ? u - num / den : u;
}
function maxErr(P, f, l, b, u) { let mx = 0, at = Math.floor((l - f + 1) / 2) + f; for (let i = 1; i < u.length - 1; i++) { const d = len(sub(bez(b, u[i]), P[f + i])); if (d > mx) { mx = d; at = f + i; } } return [mx, at]; }
function fitCubic(P, f, l, t1, t2, err, out) {
  if (l - f === 1) { const d = len(sub(P[l], P[f])) / 3; out.push([P[f], add(P[f], mul(t1, d)), add(P[l], mul(t2, d)), P[l]]); return; }
  let u = chordParams(P, f, l), b = genBezier(P, f, l, u, t1, t2), [e, split] = maxErr(P, f, l, b, u);
  if (e < err) { out.push(b); return; }
  if (e < err * 4) for (let it = 0; it < 20; it++) {
    u = u.map((v, i) => newton(b, P[f + i], v)); b = genBezier(P, f, l, u, t1, t2); [e, split] = maxErr(P, f, l, b, u);
    if (e < err) { out.push(b); return; }
  }
  split = Math.min(l - 1, Math.max(f + 1, split));
  const tc = norm(sub(P[split - 1], P[split + 1]));
  fitCubic(P, f, split, t1, tc, err, out); fitCubic(P, split, l, mul(tc, -1), t2, err, out);
}
const endTangent = (P, i, dir, look = 4) => { const j = Math.max(0, Math.min(P.length - 1, i + dir * look)); return norm(sub(P[j], P[i])); };

export function fitPath(d, o = {}) {
  const opt = { sigma: 1.5, error: 0.8, corner: 55, step: 1, precision: 2, ...o };
  const subs = parsePath(d); const parts = []; let segTotal = 0, cornerTotal = 0;
  const f = v => +v.toFixed(opt.precision);
  for (const s of subs) {
    const closed = opt.closed ?? s.closed;
    let pts = resample(flatten(s, opt.step / 2), opt.step, closed);
    if (pts.length < 3) { parts.push(`M${f(pts[0][0])} ${f(pts[0][1])}` + pts.slice(1).map(p => ` L${f(p[0])} ${f(p[1])}`).join('') + (closed ? 'Z' : '')); continue; }
    const span = Math.max(2, Math.round(4 / opt.step));
    const corners = opt.corner >= 180 ? [] : findCorners(pts, closed, opt.corner, span);
    cornerTotal += corners.length;
    const sig = opt.sigma / opt.step; const curves = [];
    if (closed && !corners.length) {
      pts = smoothClosed(pts, sig);
      const P = [...pts, pts[0]]; const t = norm(sub(pts[1], pts[pts.length - 1]));
      fitCubic(P, 0, P.length - 1, t, mul(t, -1), opt.error, curves);
    } else {
      const cuts = closed ? corners : [0, ...corners.filter(c => c > 0 && c < pts.length - 1), pts.length - 1];
      const runs = [];
      if (closed) for (let k = 0; k < cuts.length; k++) { const a = cuts[k], b = cuts[(k + 1) % cuts.length]; const run = []; for (let i = a; ; i = (i + 1) % pts.length) { run.push(pts[i]); if (i === b && run.length > 1) break; } runs.push(run); }
      else for (let k = 0; k < cuts.length - 1; k++) runs.push(pts.slice(cuts[k], cuts[k + 1] + 1));
      for (const r0 of runs) { const r = smoothRun(r0, sig, true); if (r.length < 2) continue; fitCubic(r, 0, r.length - 1, endTangent(r, 0, 1), endTangent(r, r.length - 1, -1), opt.error, curves); }
    }
    segTotal += curves.length;
    let out = `M${f(curves[0][0][0])} ${f(curves[0][0][1])}`;
    for (const c of curves) out += ` C${f(c[1][0])} ${f(c[1][1])} ${f(c[2][0])} ${f(c[2][1])} ${f(c[3][0])} ${f(c[3][1])}`;
    parts.push(out + (closed ? 'Z' : ''));
  }
  return { d: parts.join(' '), segments: segTotal, corners: cornerTotal, subpaths: subs.length };
}

/* ---------------- CLI ---------------- */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const a = process.argv.slice(2), o = {}; let d = null, inFile = null, key = null, all = null;
  for (let i = 0; i < a.length; i++) {
    const k = a[i];
    if (k === '--d') d = a[++i]; else if (k === '--in') inFile = a[++i]; else if (k === '--key') key = a[++i]; else if (k === '--all') all = a[++i];
    else if (k === '--closed') o.closed = true; else if (k === '--open') o.closed = false;
    else if (k.startsWith('--')) o[k.slice(2)] = +a[++i];
  }
  const dig = (obj, p) => p.split('.').reduce((v, s) => v?.[s], obj);
  if (inFile) { const j = JSON.parse(readFileSync(inFile, 'utf8')); if (all) { const src = dig(j, all); const res = {}; for (const [id, v] of Object.entries(src)) res[id] = fitPath(v, o); console.log(JSON.stringify(res, null, 1)); process.exit(0); } d = dig(j, key); }
  if (!d) { console.error('usage: node fitcurve.mjs --d "<path>" | --in file.json --key a.b | --all a.b  [--sigma 1.5 --error 0.8 --corner 55 --step 1 --precision 2 --closed|--open]'); process.exit(2); }
  console.log(JSON.stringify(fitPath(d, o), null, 1));
}
