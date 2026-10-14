// Overlay generator for plate checks: node overlay.mjs <config.json> <out.html>
// config: { src (relative to out.html), w, h (plate px), scale, crop:[x0,y0,x1,y1] (plate px), grid, layers:[{d|pts, stroke, w, fill, dash, r, label}] }
import fs from 'node:fs';
const cfg = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const out = process.argv[3];
const [x0, y0, x1, y1] = cfg.crop || [0, 0, cfg.w, cfg.h];
const K = cfg.scale || 4;
const g = cfg.grid || 10;
let grid = '';
for (let x = Math.ceil(x0 / g) * g; x <= x1; x += g) grid += `<line x1="${x}" y1="${y0}" x2="${x}" y2="${y1}" stroke="${x % (g * 5) === 0 ? '#06c' : '#6cf'}" stroke-width="${x % (g * 5) === 0 ? 0.35 : 0.12}" opacity=".6"/>` + (x % (g * 2) === 0 ? `<text x="${x + 0.5}" y="${y0 + 2.6}">${x}</text>` : '');
for (let y = Math.ceil(y0 / g) * g; y <= y1; y += g) grid += `<line x1="${x0}" y1="${y}" x2="${x1}" y2="${y}" stroke="${y % (g * 5) === 0 ? '#06c' : '#6cf'}" stroke-width="${y % (g * 5) === 0 ? 0.35 : 0.12}" opacity=".6"/>` + (y % (g * 2) === 0 ? `<text x="${x0 + 0.5}" y="${y + 2.6}">${y}</text>` : '');
let layers = '';
for (const L of cfg.layers || []) {
  if (L.d) layers += `<path d="${L.d}" fill="${L.fill || 'none'}" stroke="${L.stroke || '#e0f'}" stroke-width="${L.w || 0.5}" vector-effect="non-scaling-stroke" ${L.dash ? `stroke-dasharray="${L.dash}"` : ''} opacity="${L.opacity ?? 1}"/>`;
  if (L.pts) L.pts.forEach((p, i) => { layers += `<circle cx="${p[0]}" cy="${p[1]}" r="${L.r || 0.9}" fill="${L.stroke || '#e0f'}"/>`; if (L.label) layers += `<text x="${p[0] + 1.2}" y="${p[1] - 1}" fill="${L.stroke || '#e0f'}">${p[2] ?? i}</text>`; });
}
const html = `<!doctype html><meta charset="utf-8"><title>overlay</title><style>html,body{margin:0;background:#fff}svg{display:block}text{font:2.6px sans-serif;fill:#c00}</style>
<svg xmlns="http://www.w3.org/2000/svg" width="${(x1 - x0) * K}" height="${(y1 - y0) * K}" viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}">
<image href="${cfg.src}" x="0" y="0" width="${cfg.w}" height="${cfg.h}" preserveAspectRatio="none"/>
${cfg.noGrid ? '' : grid}${layers}</svg>`;
fs.writeFileSync(out, html);
console.log('wrote', out, (x1 - x0) * K, 'x', (y1 - y0) * K);
