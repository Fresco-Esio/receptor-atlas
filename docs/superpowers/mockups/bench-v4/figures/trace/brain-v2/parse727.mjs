// Parse Gray727.svg paths (absolute/relative M L H V C S Q Z), flatten to polylines in SVG units.
import fs from 'node:fs';
export const SVG727 = 'O:/Receptor Museum/atlas-app/docs/superpowers/mockups/bench-v4/figures/source-grays/Gray727.svg';

export function parseD(d) {
  const toks = d.match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g) || [];
  const subs = []; let cur = null, i = 0, cmd = null, x = 0, y = 0, sx = 0, sy = 0;
  const num = () => parseFloat(toks[i++]);
  const isCmd = t => /^[a-zA-Z]$/.test(t);
  while (i < toks.length) {
    if (isCmd(toks[i])) cmd = toks[i++];
    if (!cmd) break;
    const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
    if (C === 'Z') { if (cur) { cur.closed = true; x = sx; y = sy; } cmd = null; continue; }
    const ox = rel ? x : 0, oy = rel ? y : 0;
    if (C === 'M') { x = ox + num(); y = oy + num(); cur = { start: [x, y], segs: [], closed: false }; subs.push(cur); sx = x; sy = y; cmd = rel ? 'l' : 'L'; continue; }
    if (!cur) { cur = { start: [x, y], segs: [], closed: false }; subs.push(cur); }
    const p0 = [x, y];
    if (C === 'L') { x = ox + num(); y = oy + num(); cur.segs.push({ t: 'L', p: [p0, [x, y]] }); }
    else if (C === 'H') { x = (rel ? x : 0) + num(); cur.segs.push({ t: 'L', p: [p0, [x, y]] }); }
    else if (C === 'V') { y = (rel ? y : 0) + num(); cur.segs.push({ t: 'L', p: [p0, [x, y]] }); }
    else if (C === 'C') { const c1 = [ox + num(), oy + num()], c2 = [ox + num(), oy + num()]; x = ox + num(); y = oy + num(); cur.segs.push({ t: 'C', p: [p0, c1, c2, [x, y]] }); }
    else throw new Error('unsupported command ' + cmd);
  }
  return subs;
}

const bez = (p, t) => { const m = 1 - t; return [m*m*m*p[0][0] + 3*m*m*t*p[1][0] + 3*m*t*t*p[2][0] + t*t*t*p[3][0], m*m*m*p[0][1] + 3*m*m*t*p[1][1] + 3*m*t*t*p[2][1] + t*t*t*p[3][1]]; };

// polyline points (SVG units), step in units
export function flatten(sub, step = 1) {
  const pts = [sub.start.slice()];
  for (const s of sub.segs) {
    if (s.t === 'L') { const [a, b] = s.p; const n = Math.max(1, Math.ceil(Math.hypot(b[0]-a[0], b[1]-a[1]) / step)); for (let k = 1; k <= n; k++) pts.push([a[0] + (b[0]-a[0]) * k / n, a[1] + (b[1]-a[1]) * k / n]); }
    else { const p = s.p; const L = Math.hypot(p[1][0]-p[0][0], p[1][1]-p[0][1]) + Math.hypot(p[2][0]-p[1][0], p[2][1]-p[1][1]) + Math.hypot(p[3][0]-p[2][0], p[3][1]-p[2][1]); const n = Math.max(3, Math.ceil(L / step)); for (let k = 1; k <= n; k++) pts.push(bez(p, k / n)); }
  }
  return pts;
}

export function load727() {
  const svg = fs.readFileSync(SVG727, 'utf8');
  const re = /<path\s+([\s\S]*?)\/>/g; let m; const out = [];
  while ((m = re.exec(svg))) {
    const a = m[1];
    const d = /d="([^"]*)"/.exec(a)?.[1] || '';
    const id = /id="([^"]*)"/.exec(a)?.[1];
    const st = /style="([^"]*)"/.exec(a)?.[1] || '';
    const fill = /fill:(#[0-9a-f]{6}|none)/.exec(st)?.[1];
    const subs = parseD(d);
    out.push({ id, fill, filled: fill && fill !== 'none', subs });
  }
  return out;
}
