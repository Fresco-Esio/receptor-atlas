/* render editor/figure.json (or a given file) over the Gray 720 plate: node render-fig.mjs [in.json] [out-name] [--ul opacity] */
import fs from 'node:fs';
import { figureSVG, GROUND, INK } from './editor/figure-model.mjs';
const [inp = 'editor/figure.json', name = 'fig-now'] = process.argv.slice(2).filter(a => !a.startsWith('--'));
const ulOp = +(process.argv.find(a => a.startsWith('--ul='))?.slice(5) ?? 0);
const outline = process.argv.includes('--outline');
const fig = JSON.parse(fs.readFileSync(inp, 'utf8')), u = fig.underlay, [x, y, w, h] = fig.viewBox;
const css = outline ? `<style>#f path{fill:none!important;stroke:${process.argv.includes("--cyan")?"#00e5ff":INK}!important;stroke-width:1.4!important}</style>` : '';
const html = `<!doctype html><body style="margin:0;background:${GROUND}">${css}<svg width="1030" height="820" viewBox="${x} ${y} ${w} ${h}">
${ulOp ? `<image href="../../source-grays/Gray720.png" x="${u.x}" y="${u.y}" width="${u.w}" height="${u.h}" opacity="${ulOp}" preserveAspectRatio="none"/>` : ''}
<g id="f">${figureSVG(fig)}</g></svg></body>`;
fs.writeFileSync(`out/${name}.html`, html);
