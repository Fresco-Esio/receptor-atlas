// Records film.html end to end into atlas-tour.mp4.
//   node render.mjs            (the repo must be served on 4192: node docs/superpowers/mockups/bench-v4/final-v5/serve.mjs 4192)
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { launch, sleep } from './cdp.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const URL_ = process.env.FILM_URL || 'http://localhost:4192/docs/atlas-tour/film/film.html';
const OUT = path.join(HERE, 'atlas-tour.mp4');

const b = await launch({ width: 1920, height: 1080, port: 9335 });
await b.goto(URL_);
for (let i = 0; i < 120; i++) { if (await b.evalJS('window.filmReady === true')) break; await sleep(500); }
if (!await b.evalJS('window.filmReady === true')) { await b.close(); throw new Error('film never became ready (videos not loaded?)'); }
const plan = await b.evalJS('JSON.stringify(window.filmPlan)');
console.log('plan:', plan);
await b.startRec('film', path.join(os.tmpdir(), 'atlas-tour-frames'));
await sleep(300);
await b.evalJS('window.startFilm()');
const t0 = Date.now();
while (!await b.evalJS('window.filmDone === true')) {
  await sleep(1000);
  if (Date.now() - t0 > 8 * 60 * 1000) { console.error('film did not finish in 8 minutes'); break; }
}
await sleep(400);
const r = await b.stopRec(OUT, { fps: 30 });
console.log('film', `${r.seconds.toFixed(1)}s`, `${r.frames} frames`, `${r.fps.toFixed(1)} fps`, '->', OUT);
await b.close();
