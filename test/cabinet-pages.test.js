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

for (const page of ['cabinet-medication.html', 'receptor-function.html']) {
  test(`${page}: every local file it names is there`, () => {
    const html = readFileSync(pub(page), 'utf8');
    const refs = [...html.matchAll(/(?:href|src)="([^":#]+\.(?:css|js|html))"/g)].map(m => m[1]);
    assert.ok(refs.length > 3);
    assert.deepEqual(refs.filter(r => !existsSync(pub(r))), []);
  });
}

test('a target on a medication page and the binding on a receptor page name the same receptor', () => {
  const js = readFileSync(pub('assets/cabinet/figures.js'), 'utf8');
  const map = Object.fromEntries([...js.match(/const ENTRY = \{([^}]+)\}/)[1].matchAll(/(\w+): (\d+)/g)].map(m => [m[1], Number(m[2])]));
  const archive = readFileSync(pub('receptor-function.html'), 'utf8');
  const back = Object.fromEntries([...archive.match(/const ENTRY_TARGET = \{([^}]+)\}/)[1].matchAll(/(\d+): "(\w+)"/g)].map(m => [m[2], Number(m[1])]));
  assert.deepEqual(back, map, 'figures.js ENTRY and receptor-function.html ENTRY_TARGET must be inverses');
  const title = n => archive.match(new RegExp(`number: ${n}, title: "([^"]+)"`))?.[1];
  const labels = Object.fromEntries([...readFileSync(OUT, 'utf8').matchAll(/"id":"(\w+)","label":"([^"]+)"/g)].map(m => [m[1], m[2]]));
  for (const [id, n] of Object.entries(map)) {
    const want = { beta_1: 'β-', mu_opioid: 'μ-Opioid' }[id] ?? labels[id];
    assert.ok(title(n)?.includes(want), `${id} points at entry ${n}, ${title(n)}`);
  }
});
