/* The brain figure as editable data, shared by the handle editor (browser) and the build (node).

   A figure is { viewBox, underlay, shapes[] }. Shapes draw in array order. Each shape:
     { id, group, kind, subs: [{ closed, nodes: [{ p:[x,y], i:[x,y], o:[x,y], s:bool }] }], w0?, w1?, mid? }
   p is the anchor, i and o its incoming and outgoing Bezier handles (absolute), s marks a smooth node.

   kinds: region  ground fill, 1.5 ink edge      (cortex outline, cerebellum, stem)
          sulcus  ink fill                        (the plate's engraved sulci)
          line    1px ink stroke, open
          taper   ink fill grown from an editable centre line, width w0 -> w1 (+ mid bulge)
          cut     ground fill, 1px edge           (the diencephalic cut)
          tent    ground fill with an open edge   (fourth ventricle) */

export const INK = 'oklch(90% 0.02 80)';
export const GROUND = 'oklch(26% 0.065 25)';

const f = p => p[0].toFixed(2) + ' ' + p[1].toFixed(2);

export function subD(sub) {
  const n = sub.nodes;
  if (!n.length) return '';
  let d = 'M' + f(n[0].p);
  for (let k = 1; k < n.length; k++) d += ' C' + f(n[k - 1].o) + ' ' + f(n[k].i) + ' ' + f(n[k].p);
  if (sub.closed && n.length > 1) d += ' C' + f(n[n.length - 1].o) + ' ' + f(n[0].i) + ' ' + f(n[0].p) + 'Z';
  return d;
}
export const shapeD = s => s.subs.map(subD).join(' ');

export function bez(a, b, c, d, t) {
  const u = 1 - t;
  return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
          u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]];
}

/* dense polyline of a sub-path, step in figure units */
export function sampleSub(sub, step = 1.2) {
  const n = sub.nodes, out = [n[0].p];
  const segs = n.length - 1 + (sub.closed ? 1 : 0);
  for (let k = 0; k < segs; k++) {
    const A = n[k], B = n[(k + 1) % n.length];
    const len = Math.hypot(B.p[0] - A.p[0], B.p[1] - A.p[1]) + Math.hypot(A.o[0] - A.p[0], A.o[1] - A.p[1]) + Math.hypot(B.i[0] - B.p[0], B.i[1] - B.p[1]);
    const m = Math.max(2, Math.ceil(len / step));
    for (let j = 1; j <= m; j++) out.push(bez(A.p, A.o, B.i, B.p, j / m));
  }
  return out;
}

/* a tapered ink stroke around the centre line; width runs w0 -> w1 by arc length, plus a mid bulge.
   Or, with prof (widths at evenly spaced points along the line, as traced from a plate) and free
   ([startFree, endFree]): the traced profile, thinning to a point at free ends and rounded where it meets
   another stroke. wk scales every width. */
export function taperD(s) {
  const P = sampleSub(s.subs[0], 0.8);
  if (P.length < 2) return '';
  const acc = [0];
  for (let k = 1; k < P.length; k++) acc.push(acc[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
  const total = acc[acc.length - 1] || 1, L = [], R = [], wk = s.wk ?? 1;
  const ramp = (x, a) => { const t = Math.min(1, Math.max(0, x / a)); return Math.sqrt(t * (2 - t)); };
  const width = t => {
    if (!s.prof) return (s.w0 ?? 4) + ((s.w1 ?? 0) - (s.w0 ?? 4)) * t + (s.mid || 0) * Math.sin(Math.PI * t);
    const f = t * (s.prof.length - 1), i = Math.min(s.prof.length - 2, Math.floor(f)), w = s.prof[i] + (s.prof[i + 1] - s.prof[i]) * (f - i);
    const end = Math.min(total * 0.35, 3 * Math.max(...s.prof));
    return w * (s.free?.[0] ? ramp(acc_t(t), end) : 1) * (s.free?.[1] ? ramp(total - acc_t(t), end) : 1);
  };
  const acc_t = t => t * total;
  const nrm = [];
  for (let k = 0; k < P.length; k++) {
    const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; nrm.push([tx, ty]);
    const w = Math.max(0, width(acc[k] / total) * wk) / 2;
    L.push([P[k][0] - ty * w, P[k][1] + tx * w]); R.push([P[k][0] + ty * w, P[k][1] - tx * w]);
  }
  /* round caps where a traced stroke meets another */
  const cap = (k, end) => {
    const w = Math.max(0, width(end ? 1 : 0) * wk) / 2, [tx, ty] = nrm[k], c = P[k], out = [];
    if (w < 0.3) return out;
    const th0 = end ? Math.atan2(tx, -ty) : Math.atan2(-tx, ty);   // from the left edge (end) or right edge (start), round the front
    for (let j = 1; j < 8; j++) { const th = th0 - Math.PI * j / 8; out.push([c[0] + Math.cos(th) * w, c[1] + Math.sin(th) * w]); }
    return out;
  };
  const endCap = s.prof && !s.free?.[1] ? cap(P.length - 1, true) : [], startCap = s.prof && !s.free?.[0] ? cap(0, false) : [];
  return 'M' + [...L, ...endCap, ...R.reverse(), ...startCap].map(f).join(' L') + 'Z';
}

const S = (w, op = 1) => `stroke="${INK}" stroke-width="${w}" stroke-opacity="${op}" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"`;

export function shapeSVG(s, attrs = '') {
  const d = shapeD(s);
  switch (s.kind) {
    case 'region': return `<path ${attrs} d="${d}" fill="${GROUND}" ${S(1.5)}/>`;
    case 'sulcus': return `<path ${attrs} d="${d}" fill="${INK}" fill-opacity=".92"/>`;
    case 'line': return `<path ${attrs} d="${d}" fill="none" ${S(1, .8)}/>`;
    case 'taper': return `<path ${attrs} d="${taperD(s)}" fill="${INK}" fill-opacity=".9"/>`;
    case 'cut': return `<path ${attrs} d="${d}" fill="${GROUND}" ${S(1, .9)}/>`;
    case 'tent': return `<g ${attrs}><path d="${d}Z" fill="${GROUND}"/><path d="${d}" fill="none" ${S(1.2)}/></g>`;
    default: return '';
  }
}

/* the whole figure as SVG markup (no outer <svg>), grouped by shape.group */
export function figureSVG(fig, withIds = false) {
  let out = '', g = null;
  for (const s of fig.shapes) {
    if (s.hidden) continue;
    if (s.group !== g) { if (g !== null) out += '</g>'; out += `<g class="${s.group}">`; g = s.group; }
    out += shapeSVG(s, withIds ? `data-id="${s.id}"` : '');
  }
  return out + (g !== null ? '</g>' : '');
}

/* parse an absolute M/C/L/Z path (fitPath output) into editable sub-paths */
export function parseSubs(d) {
  const tok = d.match(/[MCLZ]|-?\d*\.?\d+(?:e-?\d+)?/gi), subs = [];
  let i = 0, cmd = '', cur = null;
  const num = () => +tok[i++], pt = () => [num(), num()];
  while (i < tok.length) {
    if (/[MCLZ]/i.test(tok[i])) cmd = tok[i++].toUpperCase();
    if (cmd === 'M') { const p = pt(); cur = { closed: false, nodes: [{ p, i: p.slice(), o: p.slice() }] }; subs.push(cur); cmd = 'L'; }
    else if (cmd === 'C') { const c1 = pt(), c2 = pt(), p = pt(); cur.nodes[cur.nodes.length - 1].o = c1; cur.nodes.push({ p, i: c2, o: p.slice() }); }
    else if (cmd === 'L') { const p = pt(), a = cur.nodes[cur.nodes.length - 1]; a.o = [a.p[0] + (p[0] - a.p[0]) / 3, a.p[1] + (p[1] - a.p[1]) / 3]; cur.nodes.push({ p, i: [p[0] - (p[0] - a.p[0]) / 3, p[1] - (p[1] - a.p[1]) / 3], o: p.slice() }); }
    else if (cmd === 'Z') {
      cur.closed = true;
      const n = cur.nodes, a = n[0], z = n[n.length - 1];
      if (n.length > 1 && Math.hypot(a.p[0] - z.p[0], a.p[1] - z.p[1]) < 0.05) { a.i = z.i; n.pop(); }
      else { z.o = [z.p[0] + (a.p[0] - z.p[0]) / 3, z.p[1] + (a.p[1] - z.p[1]) / 3]; a.i = [a.p[0] - (a.p[0] - z.p[0]) / 3, a.p[1] - (a.p[1] - z.p[1]) / 3]; }
      cmd = '';
    } else i++;
  }
  for (const sub of subs) for (const n of sub.nodes) {
    const a = Math.atan2(n.p[1] - n.i[1], n.p[0] - n.i[0]), b = Math.atan2(n.o[1] - n.p[1], n.o[0] - n.p[0]);
    const deg = Math.abs(((b - a) * 180 / Math.PI + 540) % 360 - 180);
    n.s = Math.hypot(n.o[0] - n.p[0], n.o[1] - n.p[1]) > 0.01 && Math.hypot(n.i[0] - n.p[0], n.i[1] - n.p[1]) > 0.01 && deg < 14;
  }
  return subs;
}
