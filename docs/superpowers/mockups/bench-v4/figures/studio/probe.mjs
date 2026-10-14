import { read727, mapPath, sample, bbox } from './lib.mjs';
const P = read727(), M = [-1,0,0,1,1026,0];
P.forEach((p,i)=>{ const pts=sample(mapPath(p.d,M),3); const b=bbox(pts); if (b.y1>380 && b.x1>520) console.log(i, p.outline?'OUT':p.grey?'GREY':p.filled?'F':'L', [b.x0,b.y0,b.x1,b.y1].map(v=>v.toFixed(0)).join(','), pts.length); });
const o = P.find(p=>p.outline); const pts=sample(mapPath(o.d,M),6).filter(p=>p[0]>520&&p[1]>330); console.log(JSON.stringify(pts.map(p=>p.map(v=>Math.round(v)))));
