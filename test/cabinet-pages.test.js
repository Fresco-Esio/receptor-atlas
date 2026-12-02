import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { buildCabinetData, SOURCE, OUT } from '../scripts/cabinet-data.mjs';

const lf = s => s.replace(/\r\n/g, '\n');
const pub = p => new URL(`../public/${p}`, import.meta.url);

// The Cabinet's own pages embed a copy of the Cabinet volume's roster as their offline
// fallback. A copy drifts the moment someone edits the volume and forgets the script.
test('the Cabinet pages embed the same roster as the Cabinet volume', () => {
  assert.equal(lf(readFileSync(OUT, 'utf8')), lf(buildCabinetData(readFileSync(SOURCE, 'utf8'))),
    'run: node scripts/cabinet-data.mjs');
});

for (const page of ['cabinet.html', 'cabinet-medication.html', 'cabinet-target.html']) {
  test(`${page}: every local file it names is there`, () => {
    const html = readFileSync(pub(page), 'utf8');
    const refs = [...html.matchAll(/(?:href|src)="([^":#]+\.(?:css|js|html))"/g)].map(m => m[1]);
    assert.ok(refs.length > 5);
    assert.deepEqual(refs.filter(r => !existsSync(pub(r))), []);
  });
}

test('Archive links from the Cabinet pages land on the entry of the same target', () => {
  const js = readFileSync(pub('assets/cabinet/cabinet.js'), 'utf8');
  const map = Object.fromEntries([...js.match(/const ARCHIVE = \{([^}]+)\}/)[1].matchAll(/(\w+): (\d+)/g)].map(m => [m[1], Number(m[2])]));
  const archive = readFileSync(pub('receptor-function.html'), 'utf8');
  const title = n => archive.match(new RegExp(`number: ${n}, title: "([^"]+)"`))?.[1];
  const labels = Object.fromEntries([...readFileSync(OUT, 'utf8').matchAll(/"id":"(\w+)","label":"([^"]+)"/g)].map(m => [m[1], m[2]]));
  for (const [id, n] of Object.entries(map)) {
    const want = { beta_1: 'β-', mu_opioid: 'μ-Opioid' }[id] ?? labels[id];
    assert.ok(title(n)?.includes(want), `${id} points at entry ${n}, ${title(n)}`);
  }
});
