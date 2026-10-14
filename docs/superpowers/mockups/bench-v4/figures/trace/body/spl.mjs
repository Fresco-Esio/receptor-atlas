// Uniform Catmull-Rom through points -> cubic Bezier path. Corner points take straight handles.
export const num = n => String(Math.round(n * 100) / 100);
const toKey = q => Array.isArray(q) ? { p: q, corner: false } : q;
export function spline(list, closed) {
  const P = list.map(toKey), n = P.length;
  const ix = i => closed ? ((i % n) + n) % n : Math.min(n - 1, Math.max(0, i));
  const at = i => P[ix(i)].p;
  let d = 'M' + num(P[0].p[0]) + ' ' + num(P[0].p[1]);
  const count = closed ? n : n - 1;
  for (let k = 0; k < count; k++) {
    const A = P[ix(k)], B = P[ix(k + 1)], a = at(k), b = at(k + 1);
    const chord = [b[0] - a[0], b[1] - a[1]];
    const pa = at(k + 1), pm = at(k - 1), pn = at(k + 2), pc = at(k);
    const ta = A.corner ? chord : [(pa[0] - pm[0]) / 2, (pa[1] - pm[1]) / 2];
    const tb = B.corner ? chord : [(pn[0] - pc[0]) / 2, (pn[1] - pc[1]) / 2];
    const c1 = [a[0] + ta[0] / 3, a[1] + ta[1] / 3], c2 = [b[0] - tb[0] / 3, b[1] - tb[1] / 3];
    d += ' C' + num(c1[0]) + ' ' + num(c1[1]) + ' ' + num(c2[0]) + ' ' + num(c2[1]) + ' ' + num(b[0]) + ' ' + num(b[1]);
  }
  if (closed) d += ' Z';
  return d;
}
export const corner = p => ({ p, corner: true });
