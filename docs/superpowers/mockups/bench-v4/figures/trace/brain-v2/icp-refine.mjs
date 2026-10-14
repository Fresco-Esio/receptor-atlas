// Refine the landmark affine by iterative closest point against the Gray 720 cerebral silhouette
// (round-2 trace, smoothed_dense). Brainstem and cerebellum zone is excluded from the target.
// usage: node icp.mjs init-affine.json out.json [maxDist=14]
import fs from 'node:fs';
import { load727, flatten } from './parse727.mjs';
const MIRROR = 1017.5;
const [, , initFile, outFile, maxArg] = process.argv;
const maxDist = +(maxArg || 14);
const init = JSON.parse(fs.readFileSync(initFile, 'utf8')).T;
const sil = JSON.parse(fs.readFileSync('O:/Receptor Museum/atlas-app/docs/superpowers/mockups/bench-v4/figures/trace/brain/sil720.json', 'utf8')).smoothed_dense;
// resample target to ~1px and drop the brainstem / cerebellum zone (x>300 & y>300 is cerebellum; x 235..300 & y>355 brainstem base)
const tgt = [];
for (let i = 0; i < sil.length; i++) {
  const a = sil[i], b = sil[(i + 1) % sil.length];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L));
  for (let k = 0; k < n; k++) tgt.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
}
const keep = tgt.filter(([x, y]) => !(x > 300 && y > 300) && !(x > 230 && x < 300 && y > 355));
// source: 727 outline, mirrored, in orig units then sampled ~1.5 units apart
const P = load727();
const src = P.find(p => p.id === 'path9').subs.flatMap(s => flatten(s, 1.5)).map(([x, y]) => [MIRROR - x, y]);
let T = { a: init.a, b: init.b, c: init.c, d: init.d, e: init.e, f: init.f };
const ap = (T, [x, y]) => [T.a * x + T.c * y + T.e, T.b * x + T.d * y + T.f];
// grid index on target for nearest-neighbour
const G = 8, grid = new Map();
for (const p of keep) { const k = Math.floor(p[0] / G) + ',' + Math.floor(p[1] / G); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p); }
function nearest(q) {
  let best = null, bd = Infinity; const gx = Math.floor(q[0] / G), gy = Math.floor(q[1] / G);
  for (let r = 0; r <= 4; r++) {
    for (let i = gx - r; i <= gx + r; i++) for (let j = gy - r; j <= gy + r; j++) {
      const cell = grid.get(i + ',' + j); if (!cell) continue;
      for (const p of cell) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < bd) { bd = d; best = p; } }
    }
    if (best && bd < r * G) break;
  }
  return { p: best, d: bd };
}
function solveAffine(pairs) {
  // least squares dst = M*src + t
  const N = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], rx = [0, 0, 0], ry = [0, 0, 0];
  for (const [s, d] of pairs) { const v = [s[0], s[1], 1]; for (let j = 0; j < 3; j++) { rx[j] += v[j] * d[0]; ry[j] += v[j] * d[1]; for (let k = 0; k < 3; k++) N[j][k] += v[j] * v[k]; } }
  const solve = r => { const M = N.map((row, i) => [...row, r[i]]);
    for (let i = 0; i < 3; i++) { let p = i; for (let k = i + 1; k < 3; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k; [M[i], M[p]] = [M[p], M[i]];
      for (let k = 0; k < 3; k++) if (k !== i) { const f = M[k][i] / M[i][i]; for (let j = i; j < 4; j++) M[k][j] -= f * M[i][j]; } }
    return [M[0][3] / M[0][0], M[1][3] / M[1][1], M[2][3] / M[2][2]]; };
  const [a, c, e] = solve(rx), [b, d, f] = solve(ry);
  return { a, b, c, d, e, f };
}
let stats = {};
for (let it = 0; it < 25; it++) {
  const pairs = []; let sum = 0, n = 0;
  for (const s of src) {
    const q = ap(T, s); const { p, d } = nearest(q);
    if (p && d < maxDist) { pairs.push([s, p]); sum += d; n++; }
  }
  T = solveAffine(pairs);
  stats = { it, inliers: n, of: src.length, meanDist: +(sum / Math.max(1, n)).toFixed(2) };
}
// final residual
let s2 = 0, n2 = 0, mx = 0;
for (const s of src) { const { d } = nearest(ap(T, s)); if (d < maxDist) { s2 += d; n2++; mx = Math.max(mx, d); } }
const out = { T: Object.fromEntries(Object.entries(T).map(([k, v]) => [k, +v.toFixed(5)])), MIRROR, stats, finalMeanDist: +(s2 / n2).toFixed(2), finalMaxInlier: +mx.toFixed(2), finalInliers: n2 };
console.log(JSON.stringify(out));
fs.writeFileSync(outFile, JSON.stringify({ T: out.T, MIRROR }));
