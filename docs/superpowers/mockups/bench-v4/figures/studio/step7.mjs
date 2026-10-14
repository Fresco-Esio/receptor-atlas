/* Step 6: Gray 727 cortex + Gray 720 brainstem and cerebellum (edge-snapped traces), each placed intact. */
import fs from 'node:fs';
import { read727, mapPath, fitPath, OUT } from './lib.mjs';
const paths = read727(), MIRROR = [-1, 0, 0, 1, 1026, 0];
const N = JSON.parse(fs.readFileSync(new URL('snap1-nodes.json', OUT), 'utf8'));
const k = 1.71;
/* brainstem: lengthen the medulla below the pontomedullary level so it reaches the cerebellum's lower border */
const stem720 = N.stem.map(([x, y]) => y > 425 ? [x + (y - 425) * 0.12, y + (y - 425) * 1.0] : [x, y]);
const top720 = [305, 272], CUT = [528, 392];
const stem = stem720.map(([x, y]) => [CUT[0] + (x - top720[0]) * k, CUT[1] + (y - top720[1]) * k]);
const stemBack = Math.max(...stem.filter(p => p[1] < 560).map(p => p[0]));
const cw720 = Math.max(...N.cereb.map(p=>p[0]))-Math.min(...N.cereb.map(p=>p[0])); const kc = (955 - (stemBack + 6)) / cw720;
let cb = N.cereb.map(([x, y]) => [x * kc, y * kc]);
const cx0 = Math.min(...cb.map(p => p[0])), cy0 = Math.min(...cb.map(p => p[1]));
cb = cb.map(([x, y]) => [x - cx0 + stemBack + 6, y - cy0 + 494]);
const topCut = 404; const si = stem.map((p,i)=>[p,i]).filter(([p])=>p[1]>topCut); const startI = (()=>{for(let i=0;i<stem.length;i++){const a=stem[i],b=stem[(i+1)%stem.length];if(a[1]<=topCut&&b[1]>topCut&&a[0]<560)return (i+1)%stem.length}return 0})(); const ordered=[]; for(let j=0;j<stem.length;j++){const p=stem[(startI+j)%stem.length]; if(p[1]>topCut) ordered.push(p); else if(ordered.length>5) break;} const openStem='M'+ordered.map(p=>p.map(v=>v.toFixed(2)).join(' ')).join(' L');
const d = (pts) => 'M' + pts.map(p => p.map(v => v.toFixed(2)).join(' ')).join(' L') + 'Z';
const fit = (s, o = {}) => fitPath(s, { sigma: 6, error: 1.4, corner: 100, ...o }).d;
const INK = 'oklch(90% 0.02 80)', GROUND = 'oklch(26% 0.065 25)';
const S = (w, op = 1) => `stroke="${INK}" stroke-width="${w}" stroke-opacity="${op}" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"`;
const cortex = paths.map(p => {
  const dd = mapPath(p.d, MIRROR);
  if (p.outline) return `<path d="${fitPath(dd, { sigma: 0.8, error: 0.6, corner: 70 }).d}" fill="${GROUND}" ${S(1.5)}/>`;
  if (p.grey) return '';
  if (p.filled) return `<path d="${fitPath(dd, { sigma: 0.6, error: 0.5, corner: 40 }).d}" fill="${INK}" fill-opacity=".92"/>`;
  return `<path d="${fitPath(dd, { sigma: 0.8, error: 0.6, corner: 70 }).d}" fill="none" ${S(1, .8)}/>`;
}).join('\n');
const fig = `<svg width="900" height="760" viewBox="0 0 1030 870">${cortex}
<path d="${fit(d(cb))}" fill="${GROUND}" ${S(1.5)}/>
<path d="${fit(d(stem))}" fill="${GROUND}" stroke="none"/><path d="${fitPath(openStem, { sigma: 6, error: 1.4, corner: 100, closed: false }).d}" fill="none" ${S(1.5)}/></svg>`;
fs.writeFileSync(new URL('step7.html', OUT), `<!doctype html><body style="margin:0;background:${GROUND}"><div style="position:absolute;left:30px;top:20px">${fig}</div></body>`);
fs.writeFileSync(new URL('step7-placed.json', OUT), JSON.stringify({ stem, cb }));
