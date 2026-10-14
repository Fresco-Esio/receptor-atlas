/* merge the Gray 720 tracings into the editor's figure.json (backing up the current one to editor/history/) */
import fs from 'node:fs';
import { parseSubs } from './editor/figure-model.mjs';
const F = 'editor/figure.json', fig = JSON.parse(fs.readFileSync(F, 'utf8'));
fs.mkdirSync('editor/history', { recursive: true });
fs.writeFileSync(`editor/history/figure-${new Date().toISOString().replace(/[:.]/g, '-')}-before-720.json`, JSON.stringify(fig));
const I = JSON.parse(fs.readFileSync('out/internal720.json', 'utf8'));
const sulci = JSON.parse(fs.readFileSync('out/sulci720sk.json', 'utf8'));
const by = id => fig.shapes.find(s => s.id === id);
const mk = (id, group, kind) => ({ id, group, kind, subs: parseSubs(I[id]) });
const order = [
  by('cortex'),
  ...sulci,
  { ...mk('temporal', 'midline', 'region') },
  { ...by('cut'), id: 'thalamus', group: 'midline' },
  mk('callosum', 'midline', 'region'),
  mk('septum', 'midline', 'cut'),
  mk('commissure', 'midline', 'cut'),
  mk('chiasm', 'midline', 'cut'),
  mk('mamillary', 'midline', 'cut'),
  mk('pineal', 'midline', 'cut'),
  ...fig.shapes.filter(s => ['cerebellum'].includes(s.group) || s.group === 'arbor'),
  by('ventricle-4'), by('stem'), by('pons-line'),
];
const missing = order.filter(s => !s);
if (missing.length) throw new Error('missing shapes');
const kept = new Set(order.map(s => s.id));
const dropped = fig.shapes.filter(s => !kept.has(s.id) && s.id !== 'cut').map(s => s.id);
fig.shapes = order;
fs.writeFileSync(F, JSON.stringify(fig));
console.log(fig.shapes.length, 'shapes; replaced', dropped.length, 'old shapes:', dropped.filter(i => !/^(sulcus|line)-\d+$/.test(i)).join(' ') || '(727 sulci only)');
