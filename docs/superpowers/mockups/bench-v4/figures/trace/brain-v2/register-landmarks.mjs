// Fit a transform (similarity or affine) from Gray 727 (mirrored) landmarks to Gray 720 plate landmarks.
// usage: node register.mjs landmarks.json mode(sim|aff) out.json [overlay.json]
import fs from 'node:fs';
import { load727, flatten } from './parse727.mjs';
const MIRROR = 1017.5;
const [, , lmFile, mode = 'sim', outFile = 'reg.json', ovFile] = process.argv;
const L = JSON.parse(fs.readFileSync(lmFile, 'utf8'));
// L.pairs: [{name, src:[x,y] (727 original coords, mirrored by code), dst:[x,y] (720 plate px)}]
const srcM = L.pairs.map(p => [MIRROR - p.src[0], p.src[1]]);
const dst = L.pairs.map(p => p.dst);
const n = srcM.length;
let T;
if (mode === 'sim') {
  // Umeyama similarity: dst ~ s R src + t, with R rotation, s scale
  const mx = srcM.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]);
  const my = dst.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]);
  let sxx = 0, sxy = 0, vx = 0;
  for (let i = 0; i < n; i++) {
    const a = [srcM[i][0] - mx[0], srcM[i][1] - mx[1]], b = [dst[i][0] - my[0], dst[i][1] - my[1]];
    sxx += a[0] * b[0] + a[1] * b[1]; sxy += a[0] * b[1] - a[1] * b[0]; vx += a[0] * a[0] + a[1] * a[1];
  }
  const ang = Math.atan2(sxy, sxx), s = Math.hypot(sxx, sxy) / vx;
  const c = Math.cos(ang), sn = Math.sin(ang);
  // x' = s*(c*x - sn*y) + tx ; y' = s*(sn*x + c*y) + ty
  const tx = my[0] - s * (c * mx[0] - sn * mx[1]), ty = my[1] - s * (sn * mx[0] + c * mx[1]);
  T = { mode, a: s * c, b: s * sn, c: -s * sn, d: s * c, e: tx, f: ty, scale: s, rotDeg: ang * 180 / Math.PI };
} else {
  // affine least squares: dst = M src + t
  const A = [], B = [];
  for (let i = 0; i < n; i++) { A.push([srcM[i][0], srcM[i][1], 1]); }
  const solve = (idx) => {
    // normal equations 3x3
    const N = [[0,0,0],[0,0,0],[0,0,0]], r = [0,0,0];
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { r[j] += A[i][j] * dst[i][idx]; for (let k = 0; k < 3; k++) N[j][k] += A[i][j] * A[i][k]; }
    // gaussian elimination
    const M = N.map((row, i) => [...row, r[i]]);
    for (let i = 0; i < 3; i++) { let p = i; for (let k = i + 1; k < 3; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k; [M[i], M[p]] = [M[p], M[i]];
      for (let k = 0; k < 3; k++) if (k !== i) { const f = M[k][i] / M[i][i]; for (let j = i; j < 4; j++) M[k][j] -= f * M[i][j]; } }
    return [M[0][3] / M[0][0], M[1][3] / M[1][1], M[2][3] / M[2][2]];
  };
  const rx = solve(0), ry = solve(1);
  T = { mode, a: rx[0], b: ry[0], c: rx[1], d: ry[1], e: rx[2], f: ry[2] };
}
const apply = ([x, y]) => [T.a * x + T.c * y + T.e, T.b * x + T.d * y + T.f];
// the matrix convention: x' = a*x + c*y + e ; y' = b*x + d*y + f
const res = L.pairs.map((p, i) => { const q = apply(srcM[i]); return { name: p.name, got: q.map(v => +v.toFixed(1)), want: p.dst, err: +Math.hypot(q[0] - p.dst[0], q[1] - p.dst[1]).toFixed(2) }; });
console.log(JSON.stringify({ T: Object.fromEntries(Object.entries(T).map(([k, v]) => [k, typeof v === 'number' ? +v.toFixed(5) : v])), res }, null, 1));
fs.writeFileSync(outFile, JSON.stringify({ T, MIRROR }));
if (ovFile) {
  const P = load727();
  const lines = P.map(p => {
    const pts = p.subs.flatMap(s => flatten(s, 1.5)).map(([x, y]) => apply([MIRROR - x, y]));
    const c = p.id === 'path9' ? '#e33' : p.filled ? (p.fill === '#c4c4c4' ? '#999' : '#d80') : '#3af';
    return { pts, c, w: p.id === 'path9' ? 2 : 1, closed: p.filled && p.id !== 'path95' };
  });
  fs.writeFileSync(ovFile, JSON.stringify({ lines }));
}
