import { read727, mapPath, sample } from './lib.mjs';
const P = read727(), M = [-1,0,0,1,1026,0];
const sm = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
for (const id of [35, 36]) {
  const pts = sample(mapPath(P[id].d, M), 1).map(([x,y]) => [x, y + 80*sm(720,920,x)*sm(300,499,y)]);
  const bins = {};
  for (const [x,y] of pts) { const b = Math.round(x/10)*10; (bins[b] ||= []).push(y); }
  console.log(id, Object.entries(bins).filter(([b])=>+b>780).map(([b,ys])=>`${b}:${Math.min(...ys).toFixed(0)}-${Math.max(...ys).toFixed(0)}`).join(' '));
}
