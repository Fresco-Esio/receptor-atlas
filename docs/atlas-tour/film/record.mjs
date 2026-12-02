// Records the six site clips for the tour film into clips/*.mp4.
//   node record.mjs                 all clips
//   node record.mjs catalogue bench  just those
// The bench clip needs the repo served on 4192: node docs/superpowers/mockups/bench-v4/final-v5/serve.mjs 4192
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { launch, sleep, PAGE } from './cdp.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CLIPS = path.join(HERE, 'clips'); fs.mkdirSync(CLIPS, { recursive: true });
const FRAMES = path.join(os.tmpdir(), 'atlas-tour-frames');
const SITE = 'https://fresco-esio.github.io/receptor-atlas/';
const CAB = SITE + 'neuroreceptor_pharmacology_explorer_dashboard.html';
const BENCH = 'http://localhost:4192/docs/superpowers/mockups/bench-v4/final-v5/index.html';
const only = process.argv.slice(2);

const b = await launch({ width: 1920, height: 1080 });
const { evalJS, goto, cursor, moveTo, click, centre, type, startRec, stopRec } = b;
console.log('h264 in page:', await evalJS(`document.createElement('video').canPlayType('video/mp4; codecs="avc1.640028"')`));

const hold = sleep;
async function open(url, settle = 1200) { await goto(url); await cursor(); await hold(settle); }
async function clickEl(expr, ms = 600, dx = 0, dy = 0) { const c = await centre(expr, dx, dy); if (!c) throw new Error('missing: ' + expr); await click(c.x, c.y, ms); return c; }
async function hoverEl(expr, ms = 600, dx = 0, dy = 0) { const c = await centre(expr, dx, dy); if (!c) throw new Error('missing: ' + expr); await moveTo(c.x, c.y, ms); return c; }
async function scrollWindowTo(expr, offset, ms) { const r = await evalJS(PAGE.scrollElTo(expr, offset, ms)); if (r === 'missing') throw new Error('scroll target missing: ' + expr); }
async function scrollBoxTo(scrollerExpr, y, ms) { await evalJS(PAGE.scrollTo(scrollerExpr, y, ms)); }

const clips = {
  // 0:30  The rotunda: the title, then the three volumes.
  async rotunda() {
    await open(SITE, 300); await startRec('rotunda', FRAMES);
    await hold(3200);
    await clickEl(PAGE.byText('button', 'Got it'), 900); await hold(900);
    await scrollWindowTo(`document.querySelector('#first-volume')`, 0, 2600); await hold(2600);
    await scrollWindowTo(`document.querySelectorAll('article.vol')[1]`, 0, 2400); await hold(2600);
    await scrollWindowTo(`document.querySelectorAll('article.vol')[2]`, 0, 2400); await hold(2800);
    return stopRec(path.join(CLIPS, 'rotunda.mp4'));
  },

  // 0:48  The Archive: the title, the serotonin hall, the 5-HT2A plate, the index.
  async archive() {
    await open(SITE + 'receptor-function.html', 300); await startRec('archive', FRAMES);
    await hold(3200);
    await scrollWindowTo(PAGE.byText('h1, h2, h3, header, section', 'The Serotonin System'), 120, 2400); await hold(2600);
    await scrollWindowTo(`(${PAGE.byText('h1, h2, h3', '5-HT2A Receptor')}).closest('article, section')`, 0, 2400); await hold(4800);
    await clickEl(PAGE.byText('button, a', 'Index', true), 900); await hold(3200);
    await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await hold(1400);
    return stopRec(path.join(CLIPS, 'archive.mp4'));
  },

  // 1:15  The Cabinet: D2 at tone, blocked, pushed, back to tone, then the binding list.
  async cabinet() {
    await open(CAB, 600); await startRec('cabinet', FRAMES);
    await hold(1800);
    await clickEl(PAGE.byText('button, li, a, [role=option], [role=button]', 'Dopamine D2 Receptor'), 900); await hold(2600);
    await clickEl(`document.querySelector('#sim-under')`, 800); await hold(3600);
    await clickEl(`document.querySelector('#sim-over')`, 700); await hold(3600);
    await clickEl(`document.querySelector('#sim-normal')`, 700); await hold(1800);
    const head = PAGE.byText('h3, h4, div, span', 'Binding at this target');
    const sc = PAGE.scroller(head);
    const y = await evalJS(`(() => { const el = ${head}; const sc = ${sc}; return sc.scrollTop + el.getBoundingClientRect().top - sc.getBoundingClientRect().top - 24; })()`);
    await scrollBoxTo(sc, y, 2200); await hold(1200);
    await hoverEl(PAGE.byText('span, div, td', 'Risperidone'), 900); await hold(3200);
    await hoverEl(PAGE.byText('a, button, div', 'what it does'), 900); await hold(1200);
    await hoverEl(PAGE.byText('a, button, div', 'how it presents'), 700); await hold(1600);
    return stopRec(path.join(CLIPS, 'cabinet.mp4'));
  },

  // 1:50  The Catalogue, the long clip.
  async catalogue() {
    await open(CAB + '#catalogue', 600); await startRec('catalogue', FRAMES);
    await hold(3400);
    // the rose follows the pointer down the SSRIs
    const agent = (name) => PAGE.leafIn('.matrix', name);
    for (const name of ['Fluoxetine', 'Sertraline', 'Paroxetine', 'Escitalopram', 'Citalopram', 'Fluvoxamine']) { await hoverEl(agent(name), 650); await hold(900); }
    await hold(600);
    // down to the second-generation antipsychotics
    const matrix = `document.querySelector('.matrix')`;
    const rowY = async (name) => evalJS(`(() => { const el = ${agent(name)}; const sc = ${matrix}; return sc.scrollTop + el.getBoundingClientRect().top - sc.getBoundingClientRect().top; })()`);
    await scrollBoxTo(matrix, (await rowY('Risperidone')) - 130, 2400); await hold(900);
    for (const name of ['Olanzapine', 'Quetiapine', 'Ziprasidone', 'Aripiprazole']) { await hoverEl(agent(name), 650); await hold(1000); }
    // pin risperidone, compare quetiapine and clozapine against it
    await clickEl(agent('Risperidone'), 800); await hold(2600);
    await hoverEl(agent('Quetiapine'), 700); await hold(3400);
    const cloz = await centre(agent('Clozapine'));
    if (!cloz || cloz.y > 1000) { await scrollBoxTo(matrix, (await rowY('Risperidone')) - 40, 1200); await hold(400); }
    await hoverEl(agent('Clozapine'), 700); await hold(3400);
    // a single dot and its tooltip
    await hoverEl(`document.querySelector('.dot[data-agent="Clozapine"][data-target="dopamine_d2"]')`, 700); await hold(3600);
    // anchor D2
    await clickEl(`document.querySelector('.col-head[data-col="dopamine_d2"]')`, 900); await hold(2600);
    await scrollBoxTo(matrix, 0, 2600); await hold(1800);
    await scrollBoxTo(matrix, 2600, 3600); await hold(1800);
    await clickEl(`document.querySelector('.anchor-clear') || document.querySelector('.col-head[data-col="dopamine_d2"]')`, 900); await hold(1400);
    // the filter
    await clickEl(`document.querySelector('.matrix input[type=search], input[placeholder="Filter agents"]')`, 800); await hold(300);
    await type('cloz', 160); await hold(2600);
    await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'a', code: 'KeyA', modifiers: 2, windowsVirtualKeyCode: 65 });
    await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'a', code: 'KeyA', modifiers: 2, windowsVirtualKeyCode: 65 });
    await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 });
    await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 });
    await hold(1200);
    // the legend and the rose, to close
    await hoverEl(PAGE.byText('span, div, li', 'Never screened'), 900); await hold(2000);
    await hoverEl(`document.querySelector('.radar-col svg, .radar-col canvas, .radar-col')`, 900); await hold(2600);
    return stopRec(path.join(CLIPS, 'catalogue.mp4'));
  },

  // 3:10  The Ledger: dopamine, the D2 row, the NMS card, the way back.
  async ledger() {
    await open(SITE + 'neuroreceptor_clinical_table.html', 400); await startRec('ledger', FRAMES);
    await hold(2600);
    await clickEl(PAGE.byText('button', 'Dopamine', true), 900); await hold(2400);
    const row = `(${PAGE.leaf('Dopamine D2 Receptor')}).closest('tr')`;
    const sc = PAGE.scroller(row);
    await scrollWindowTo(`(${sc}) === document.scrollingElement ? (${row}) : (${sc})`, 140, 1600); await hold(600);
    await clickEl(`(${row}).querySelector('.expander') || (${row})`, 800); await hold(2800);
    await clickEl(`(${row}).querySelector('.term-link') || document.querySelector('.term-link')`, 900); await hold(4200);
    await clickEl(PAGE.byText('button', 'Acknowledged'), 800); await hold(1400);
    const back = await centre(`${PAGE.byText('a, button', 'Cabinet')}`);
    if (back && back.y > 0 && back.y < 1080) { await moveTo(back.x, back.y, 900); } else { await moveTo(960, 700, 900); }
    await hold(2200);
    return stopRec(path.join(CLIPS, 'ledger.mp4'));
  },

  // 3:35  The bench mockup: dose, then time.
  async bench() {
    await open(BENCH, 200); await startRec('bench', FRAMES);
    await hold(4200);
    const rails = `[...document.querySelectorAll('input[type=range]')]`;
    const dose = `(${rails}).find(i => +i.max === 800)`;
    const time = `(${rails}).find(i => +i.max === 1000)`;
    const drag = async (inputExpr, to, ms) => {
      const r = await centre(inputExpr);
      const [min, max, from] = await evalJS(`(() => { const i = ${inputExpr}; return [+i.min, +i.max, +i.value]; })()`);
      const xAt = v => r.left + 8 + (r.w - 16) * (v - min) / (max - min);
      await moveTo(xAt(from), r.y, 700); await hold(200);
      await b.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: xAt(from), y: r.y, button: 'left', clickCount: 1 });
      const steps = Math.max(2, Math.round(ms / 33));
      const setV = `Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set`;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps; const e = t < .5 ? 2*t*t : 1 - Math.pow(-2*t+2, 2)/2; const v = Math.round(from + (to - from) * e);
        await evalJS(`(() => { const i = ${inputExpr}; (${setV}).call(i, ${v}); i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
        await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: xAt(v), y: r.y, button: 'left', buttons: 1 });
        await sleep(33);
      }
      await b.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: xAt(to), y: r.y, button: 'left', clickCount: 1 });
      await evalJS(`(() => { const i = ${inputExpr}; i.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
    };
    await drag(dose, 50, 2400); await hold(2200);
    await drag(dose, 600, 2600); await hold(2400);
    await drag(time, 440, 2400); await hold(2200);   // about one day in
    await drag(time, 808, 2000); await hold(1800);   // back to two weeks
    await hoverEl(PAGE.byText('button, span, div', 'Hypothalamus'), 900); await hold(2800);
    return stopRec(path.join(CLIPS, 'bench.mp4'));
  },
};

const run = only.length ? only : Object.keys(clips);
for (const name of run) {
  try { const r = await clips[name](); console.log(name, `${r.seconds.toFixed(1)}s`, `${r.frames} frames`, `${r.fps.toFixed(1)} fps`); }
  catch (e) { console.error('FAILED', name, e.message); try { await b.send('Page.stopScreencast'); } catch {} }
}
await b.close();
