/* preview the circuit layer over the figure: node circuits-preview.mjs [--ul] */
import fs from 'node:fs';
import { figureSVG, GROUND, INK } from './editor/figure-model.mjs';
import { SOURCES, TARGETS, REGIONS, ROUTES } from './circuits.mjs';
const fig = JSON.parse(fs.readFileSync('editor/figure.json', 'utf8')), u = fig.underlay, ul = process.argv.includes('--ul');
const C = { pfc: 'oklch(78% 0.13 230)', str: 'oklch(72% 0.17 30)', nac: 'oklch(80% 0.14 85)', hyp: 'oklch(78% 0.12 150)', amy: 'oklch(75% 0.13 300)' };
const SRC = { pfc: 'lc', str: 'sn', nac: 'vta', hyp: 'tmn', amy: 'raphe' };
const reg = Object.entries(REGIONS).map(([id, r]) => r.kind === 'projected'
  ? `<path d="${r.d}" fill="none" stroke="${C[id]}" stroke-width="1.2"/>`
  : `<path d="${r.d}" fill="${C[id]}" fill-opacity="${id === 'pfc' ? .1 : .42}" stroke="${id === 'pfc' ? C[id] : 'none'}" ${id === 'pfc' ? 'clip-path="url(#sil)"' : ''}/>`).join('');
const routes = Object.entries(ROUTES).map(([k, d]) => `<path d="${d}" fill="none" stroke="${C[k.split('-')[1]]}" stroke-width="2.4" stroke-linecap="round"/>`).join('');
const nodes = Object.entries(TARGETS).map(([k, p]) => `<circle cx="${p[0]}" cy="${p[1]}" r="7" fill="${C[k]}"/>`).join('')
  + Object.entries(SOURCES).map(([k, p]) => `<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="none" stroke="${INK}" stroke-width="1.4"/><text x="${p[0] + 9}" y="${p[1] + 4}" fill="${INK}" font: font-size="13" font-family="system-ui">${k.toUpperCase()}</text>`).join('');
const sil = JSON.parse(fs.readFileSync(fs.readdirSync('editor/history').filter(f => f.endsWith('before-720.json')).map(f => 'editor/history/' + f).pop(), 'utf8')).shapes.find(s => s.id === 'cortex');
const { shapeD } = await import('./editor/figure-model.mjs');
const order = fig.shapes.map(s => s.id), at = order.indexOf('temporal');
const before = { shapes: fig.shapes.slice(0, at) }, after = { shapes: fig.shapes.slice(at) };
fs.writeFileSync('out/circuits.html', `<!doctype html><body style="margin:0;background:${GROUND}"><svg width="1030" height="820" viewBox="0 0 1030 820"><defs><clipPath id="sil"><path d="${shapeD(sil)}"/></clipPath></defs>
${ul ? `<image href="../../source-grays/Gray720.png" x="${u.x}" y="${u.y}" width="${u.w}" height="${u.h}" opacity=".5" preserveAspectRatio="none"/>` : ''}
${figureSVG(before)}${reg.replace(/<path d="[^"]*" fill="none"[^>]*\/>/g, '')}${figureSVG(after)}${reg.match(/<path d="[^"]*" fill="none"[^>]*\/>/g).join('')}${routes}${nodes}</svg></body>`);
