/* Builds shoot.mjs step files from the scenario groups in scenarios.mjs.
   node tests/build-steps.mjs [group]     -> tests/steps/<group>.json   (all groups when no name is given)
   Step 0 installs tests/helpers.js into the page; each scenario is one step that runs in the page and records
   its checks in window.RESULTS; the last step returns them. Run a group with:
   node shoot.mjs http://127.0.0.1:4191/index.html --steps tests/steps/<group>.json --out tests/shots --prefix <group> */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { groups } from './scenarios.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const only = process.argv[2];
const helpers = fs.readFileSync(path.join(HERE, 'helpers.js'), 'utf8');
fs.mkdirSync(path.join(HERE, 'steps'), { recursive: true });

for (const [file, scenarios] of Object.entries(groups)) {
  if (only && only !== file) continue;
  const steps = [{ name: 'install-helpers', shot: false, wait: 300, js: helpers }];
  for (const sc of scenarios) {
    steps.push({ name: sc.name, wait: 250, js: `await H.scenario(${JSON.stringify(sc.name)}, ${sc.run.toString()});` });
  }
  steps.push({ name: 'results', shot: false, wait: 10, read: 'return window.RESULTS' });
  fs.writeFileSync(path.join(HERE, 'steps', file + '.json'), JSON.stringify(steps, null, 1));
  console.log('wrote steps/' + file + '.json', scenarios.length, 'scenarios');
}
