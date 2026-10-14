/* Shared helpers for the brain studio: read Gray's Fig. 727 (vector), map paths through affine transforms,
   sample outlines, and register one point set onto another (ICP with a similarity transform). */
import fs from 'node:fs';
import { parsePath, flatten, fitPath } from '../../../tools/fitcurve.mjs';
export { parsePath, flatten, fitPath };

export const SRC = new URL('../source-grays/', import.meta.url);
export const OUT = new URL('./out/', import.meta.url);
fs.mkdirSync(OUT, { recursive: true });

export function read727() {
  const s = fs.readFileSync(new URL('Gray727.svg', SRC), 'utf8').replace(/<text[\s\S]*?<\/text>/g, '');
  return [...s.matchAll(/<path[\s\S]*?\/>/g)].map((m, i) => {
    const t = m[0];
    const style = (t.match(/style="([^"]*)"/) || [])[1] || '';
    return { i, id: (t.match(/\sid="([^"]*)"/) || [])[1], d: t.match(/\sd="([^"]*)"/)[1],
      filled: /fill:#000000/.test(style), grey: /fill:#c4c4c4/.test(style), outline: /fill:#ffffff/.test(style), style };
  });
}

/* affine m = [a,b,c,d,e,f]: x' = a x + c y + e, y' = b x + d y + f */
export const apply = (m, p) => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];
export const compose = (m2, m1) => [
  m2[0] * m1[0] + m2[2] * m1[1], m2[1] * m1[0] + m2[3] * m1[1],
  m2[0] * m1[2] + m2[2] * m1[3], m2[1] * m1[2] + m2[3] * m1[3],
  m2[0] * m1[4] + m2[2] * m1[5] + m2[4], m2[1] * m1[4] + m2[3] * m1[5] + m2[5]];
export function mapPath(d, m, prec = 2) {
  const f = v => +v.toFixed(prec), P = p => { const q = apply(m, p); return `${f(q[0])} ${f(q[1])}`; };
  return parsePath(d).map(s => `M${P(s.start)}` + s.segs.map(g => g.t === 'L' ? ` L${P(g.p[1])}` : ` C${P(g.p[1])} ${P(g.p[2])} ${P(g.p[3])}`).join('') + (s.closed ? 'Z' : '')).join(' ');
}
export const sample = (d, step = 2) => parsePath(d).flatMap(s => flatten(s, step));

/* Umeyama similarity (scale, rotation, translation) from matched pairs */
function similarity(A, B) {
  const n = A.length; let ax = 0, ay = 0, bx = 0, by = 0;
  for (let i = 0; i < n; i++) { ax += A[i][0]; ay += A[i][1]; bx += B[i][0]; by += B[i][1]; }
  ax /= n; ay /= n; bx /= n; by /= n;
  let sxx = 0, sxy = 0, va = 0;
  for (let i = 0; i < n; i++) { const x = A[i][0] - ax, y = A[i][1] - ay, u = B[i][0] - bx, v = B[i][1] - by; sxx += x * u + y * v; sxy += x * v - y * u; va += x * x + y * y; }
  const th = Math.atan2(sxy, sxx), s = Math.hypot(sxx, sxy) / va, c = Math.cos(th) * s, sn = Math.sin(th) * s;
  return [c, sn, -sn, c, bx - (c * ax - sn * ay), by - (sn * ax + c * ay)];
}
export function icp(A, B, init, iters = 60) {
  let m = init; let err = 0;
  for (let k = 0; k < iters; k++) {
    const TA = A.map(p => apply(m, p)); const pairsA = [], pairsB = []; err = 0;
    for (let i = 0; i < TA.length; i++) { let best = 1e18, bj = 0; for (let j = 0; j < B.length; j++) { const dx = TA[i][0] - B[j][0], dy = TA[i][1] - B[j][1], d2 = dx * dx + dy * dy; if (d2 < best) { best = d2; bj = j; } } pairsA.push(A[i]); pairsB.push(B[bj]); err += Math.sqrt(best); }
    err /= TA.length; m = similarity(pairsA, pairsB);
  }
  return { m, err };
}
export const bbox = P => { const xs = P.map(p => p[0]), ys = P.map(p => p[1]); return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; };

/* a tapered stroke as a filled shape, in the manner of the plate's engraved sulci.
   pts: centre-line points; w0 width at the start, w1 at the end; profile bulges in the middle when mid is set */
export function taper(pts, w0, w1 = 0, mid = 0) {
  const d = 'M' + pts.map(p => p.join(' ')).join(' L');
  const smooth = flatten(parsePath(fitPath(d, { sigma: 2, error: 0.8, corner: 120, closed: false }).d)[0], 1.5);
  const n = smooth.length, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = smooth[Math.max(0, i - 1)], b = smooth[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const t = i / (n - 1); const w = (w0 + (w1 - w0) * t + mid * Math.sin(Math.PI * t)) / 2;
    L.push([smooth[i][0] - ty * w, smooth[i][1] + tx * w]); R.push([smooth[i][0] + ty * w, smooth[i][1] - tx * w]);
  }
  const ring = [...L, ...R.reverse()];
  return fitPath('M' + ring.map(p => p.map(v => v.toFixed(2)).join(' ')).join(' L') + 'Z', { sigma: 0.6, error: 0.4, corner: 100 }).d;
}
