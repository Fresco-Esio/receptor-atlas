// Round 5 brain figure: centrelines for the heavy bands, one-weight sulci, clean PFC zone, brainstem edge, dead code removed.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
import { loadBrain, bboxOf } from './load.mjs';
import * as fc from '../../../../tools/fitcurve.mjs';
const FILE = path.join(HERE, '../../brain-grays.js');
const SRC = path.join(HERE, 'brain-grays.round4.js');
const D = loadBrain(SRC);
const DELETE = new Set(['r-chiasm', 'f-path109', 'f-path117', 'f-path171']);   // floating marks (judge P2) and the seam stub
const fmt = d => d.replace(/(\d+\.\d{2})\d+/g, '$1');

// the centreline of a tapered band: bin its outline along the principal axis, take each bin's mean
function centreline(d, nBins) {
  const sub = fc.parsePath(d)[0];
  const P = fc.flatten(sub, 1);
  const n = P.length; let mx = 0, my = 0;
  P.forEach(([x, y]) => { mx += x; my += y; }); mx /= n; my /= n;
  let sxx = 0, sxy = 0, syy = 0;
  P.forEach(([x, y]) => { const dx = x - mx, dy = y - my; sxx += dx * dx; sxy += dx * dy; syy += dy * dy; });
  const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy);
  const ux = Math.cos(ang), uy = Math.sin(ang);
  const T = P.map(([x, y]) => (x - mx) * ux + (y - my) * uy);
  const t0 = Math.min(...T), t1 = Math.max(...T);
  const bins = Array.from({ length: nBins }, () => []);
  P.forEach((p, i) => { const k = Math.min(nBins - 1, Math.floor((T[i] - t0) / (t1 - t0 || 1) * nBins)); bins[k].push(p); });
  const out = [];
  bins.forEach(b => { if (b.length) out.push([b.reduce((s, p) => s + p[0], 0) / b.length, b.reduce((s, p) => s + p[1], 0) / b.length]); });
  return out;
}
const polyD = pts => 'M' + pts.map(p => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join(' L');

let out = [];
for (const [id, cl, kind, order, clip, d0] of D.ELEMENTS) {
  if (DELETE.has(id)) continue;
  const b = bboxOf(d0, fc);
  if (kind === 'sulcus' && b.len < 6) continue;                 // sub-3 px ticks (judge P2)
  let d = d0, k = kind, c = cl;
  if (kind === 'heavy') {                                         // tapered band -> one centreline stroke
    const span = Math.max(b.w, b.h);
    const pts = centreline(d0, Math.max(6, Math.round(span / 4)));
    d = fc.fitPath(polyD(pts), { sigma: 2, error: 0.8, corner: 60 }).d;
    k = 'sulcus'; c = 'region sulcus';
  } else if (kind === 'sulcus') {
    d = fc.fitPath(d0, { sigma: 2, error: 0.8, corner: 60 }).d;
  } else if (id === 'r-pfc') {
    // the zone overshoots the outline (top, bottom and anterior): the silhouette clip then makes clean junctions
    const head = 'M275 40 L262 66 ';
    const i0 = d0.indexOf('C260 75.8');
    const i1 = d0.indexOf('151.9 345.8') + '151.9 345.8'.length;
    const body = d0.slice(i0, i1);
    d = fc.fitPath(head + body + ' L165 420 L-12 420 L-12 40 L275 40 Z', { sigma: 3, error: 0.8, corner: 60 }).d;
  } else if (id === 'o-brainstem') {
    // the straight right edge gets a convex bulge (judge P2: one continuous curve, no straight vertical run)
    const edited = d0.replace('C333.8 357.4 338.2 388.8 337.9 420 C337.9 427.6 338 443.1 332.5 448.9', 'C340.6 357.4 344.2 388.8 343.4 420 C342.8 427.6 340 443.1 332.5 448.9');
    if (edited === d0) throw new Error('brainstem edge anchor not found');
    d = fc.fitPath(edited, { sigma: 2.5, error: 0.8, corner: 70 }).d;
  }
  out.push([id, c, k, order, clip, d]);
}
const lines = out.map(([id, c, k, o, cp, d]) => `    [${JSON.stringify(id)}, ${JSON.stringify(c)}, ${JSON.stringify(k)}, ${o}, ${cp}, ${JSON.stringify(d)}]`);
let txt = fs.readFileSync(SRC, 'utf8');
const a = txt.indexOf('  const ELEMENTS = [\n'), bEnd = txt.indexOf('\n  ];\n', a);
if (a < 0 || bEnd < 0) throw new Error('ELEMENTS block not found');
txt = txt.slice(0, a) + '  const ELEMENTS = [\n' + lines.join(',\n') + txt.slice(bEnd, bEnd + 1) + txt.slice(bEnd + 1 + 0);
// drop the unused label slots (v2 LABEL_SLOTS: nothing reads them)
const L = txt.split('\n');
const li = L.findIndex(l => l.includes('const LABEL_SLOTS'));
if (li < 0) throw new Error('LABEL_SLOTS not found');
L.splice(li - 3, 4);
txt = L.join('\n').replace('    labelSlots: LABEL_SLOTS,\n', '').replace(/\n    heavy: [^\n]*/, '');
txt = txt.replace('- region sulcus: thin strokes; heavy: tapered fills (themeable with --fig-fine).', '- region sulcus: one-weight strokes (round 5: the heavy tapered bands are centrelines now, and sub-3 px ticks are gone).');
fs.writeFileSync(FILE, txt);
console.log('elements', out.length, 'of', D.ELEMENTS.length);
