// Re-takes the tour's screenshots from the live site with headless Chrome over the
// DevTools protocol (no playwright needed; Node 22+ for the global WebSocket).
//   node shoot.mjs            every shot
//   node shoot.mjs catalogue-plate ledger-row     just those
// The bench shot needs the bench served on 4192 first:
//   node docs/superpowers/mockups/bench-v4/final-v5/serve.mjs 4192
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'shots');
const PROFILE = path.join(os.tmpdir(), 'atlas-tour-chrome-profile');
const PORT = 9333;
const SITE = 'https://fresco-esio.github.io/receptor-atlas/';
const only = process.argv.slice(2);

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`,
  '--window-size=1440,900', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
  '--disable-gpu', 'about:blank'
], { stdio: 'ignore' });

let targets;
for (let i = 0; i < 50; i++) {
  try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); break; } catch { await sleep(200); }
}
if (!targets) { chrome.kill(); throw new Error('chrome did not start'); }
const page = targets.find(t => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

let id = 0; const pending = new Map(); const listeners = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); }
  else if (m.method) listeners.forEach(l => l(m));
};
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const once = (method) => new Promise(res => { const l = (m) => { if (m.method === method) { listeners.splice(listeners.indexOf(l), 1); res(m.params); } }; listeners.push(l); });
const evalJS = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error('page error: ' + JSON.stringify(r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
};

await send('Page.enable'); await send('Runtime.enable');
async function viewport(w, h) { await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: false }); }
async function goto(url) { const blank = once('Page.loadEventFired'); await send('Page.navigate', { url: 'about:blank' }); await blank; const loaded = once('Page.loadEventFired'); await send('Page.navigate', { url }); await loaded; await evalJS('document.fonts.ready.then(()=>true)'); }
async function shot(name) {
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(data, 'base64'));
  console.log('shot', name);
}
async function hover(selectorExpr) {
  const box = await evalJS(`(() => { const el = ${selectorExpr}; if (!el) return null; el.scrollIntoView({block:'center'}); const r = el.getBoundingClientRect(); return {x: r.x + r.width/2, y: r.y + r.height/2}; })()`);
  if (!box) throw new Error('hover target missing: ' + selectorExpr);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: box.x, y: box.y });
  return box;
}
async function click(selectorExpr) {
  const box = await hover(selectorExpr);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: box.x, y: box.y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: box.x, y: box.y, button: 'left', clickCount: 1 });
}
const byText = (sel, text) => `(() => { const t = ${JSON.stringify(text.toLowerCase())}; const ok = e => (e.textContent||'').toLowerCase().includes(t); const els = [...document.querySelectorAll(${JSON.stringify(sel)})].filter(ok); return els.find(e => ![...e.children].some(c => ok(c))) || els[0]; })()`;
const scrollMatrixTo = (name) => `(async () => { const t = ${JSON.stringify(name.toLowerCase())}; const leaf = () => [...document.querySelectorAll('.matrix *')].find(e => e.children.length === 0 && (e.textContent||'').trim().toLowerCase() === t); const sc = document.querySelector('.matrix'); for (let i = 0; i < 60; i++) { const hit = leaf(); if (hit) { const r = hit.getBoundingClientRect(), c = sc.getBoundingClientRect(); if (r.top > c.top + 80 && r.bottom < c.bottom - 80) return {x: r.x + r.width/2, y: r.y + r.height/2}; } sc.scrollTop += 200; await new Promise(r => setTimeout(r, 100)); } return null; })()`;
const CAB = SITE + 'neuroreceptor_pharmacology_explorer_dashboard.html';
const pickD2 = async () => { await click(byText('button, li, a, [role=option], [role=button]', 'Dopamine D2 Receptor')); };

const shots = {
  async 'shell-hero'() { await viewport(1440, 900); await goto(SITE); await sleep(3500); await shot('shell-hero'); },
  async 'shell-volumes'() { await viewport(1440, 900); await goto(SITE); await sleep(1500);
    await evalJS(`document.querySelector('#first-volume').scrollIntoView({block:'start'}); true`); await sleep(2500); await shot('shell-volumes'); },
  async 'archive-hero'() { await viewport(1440, 900); await goto(SITE + 'receptor-function.html'); await sleep(3500); await shot('archive-hero'); },
  async 'archive-specimen'() { await viewport(1440, 900); await goto(SITE + 'receptor-function.html'); await sleep(1500);
    console.log('arch', await evalJS(`(() => { const el = [...document.querySelectorAll('h1,h2,h3,h4')].find(h => /5-HT2A Receptor/i.test(h.textContent)); if (!el) return 'no heading'; const art = el.closest('article, section') || el; art.scrollIntoView({block:'start'}); return art.tagName + '.' + art.className; })()`));
    await sleep(4000); await shot('archive-specimen'); },
  async 'cabinet-receptor'() { await viewport(1440, 900); await goto(CAB); await sleep(1500); await pickD2(); await sleep(3000); await shot('cabinet-receptor'); },
  async 'cabinet-antagonism'() { await viewport(1440, 900); await goto(CAB); await sleep(1500); await pickD2(); await sleep(1500);
    await click(`document.querySelector('#sim-under')`); await sleep(2500); await shot('cabinet-antagonism'); },
  async 'cabinet-binding-list'() { await viewport(1440, 900); await goto(CAB); await sleep(1500); await pickD2(); await sleep(2000);
    await evalJS(`(() => { const el = ${byText('h3, h4, div, span', 'Binding at this target')}; el.scrollIntoView({block:'start'}); window.scrollBy(0,-90); return true; })()`);
    await sleep(1500); await shot('cabinet-binding-list'); },
  async 'catalogue-plate'() { await viewport(1440, 900); await goto(CAB + '#catalogue'); await sleep(4000); await shot('catalogue-plate'); },
  async 'catalogue-matrix'() { await viewport(1440, 900); await goto(CAB + '#catalogue'); await sleep(2500);
    console.log('scrolled', await evalJS(scrollMatrixTo('Risperidone'))); await sleep(1500); await shot('catalogue-matrix'); },
  async 'catalogue-hover'() { await viewport(1440, 900); await goto(CAB + '#catalogue'); await sleep(2500);
    const box = await evalJS(scrollMatrixTo('Quetiapine')); console.log('box', JSON.stringify(box)); if (!box) throw new Error('no quetiapine row');
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: box.x, y: box.y }); await sleep(1500); await shot('catalogue-hover'); },
  async 'catalogue-anchor'() { await viewport(1440, 900); await goto(CAB + '#catalogue'); await sleep(2500);
    console.log('anchor', await evalJS(`(() => { const b = document.querySelector('.col-head[data-col="dopamine_d2"]'); if (!b) return 'no D2 head'; b.click(); return 'clicked'; })()`));
    await sleep(3000); await shot('catalogue-anchor'); },
  async 'catalogue-tooltip'() { await viewport(1440, 900); await goto(CAB + '#catalogue'); await sleep(2500);
    const b0 = await evalJS(scrollMatrixTo('Quetiapine')); if (!b0) throw new Error('no quetiapine row');
    const box = await evalJS(`(() => { const d = document.querySelector('.dot[data-agent="Quetiapine"][data-target="dopamine_d2"]'); const r = d.getBoundingClientRect(); return {x: r.x + r.width/2, y: r.y + r.height/2}; })()`);
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: box.x - 40, y: box.y }); await sleep(200);
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: box.x, y: box.y }); await sleep(1500); await shot('catalogue-tooltip'); },
  async 'ledger-top'() { await viewport(1440, 900); await goto(SITE + 'neuroreceptor_clinical_table.html'); await sleep(3000); await shot('ledger-top'); },
  async 'ledger-row'() { await viewport(1440, 900); await goto(SITE + 'neuroreceptor_clinical_table.html'); await sleep(1500);
    console.log('row', await evalJS(`(() => { const leaf = [...document.querySelectorAll('*')].find(e => e.children.length === 0 && /Dopamine D2 Receptor/i.test(e.textContent)); if (!leaf) return 'no leaf'; const row = leaf.closest('tr, [role=row], article, li, .row') || leaf; row.scrollIntoView({block:'start', inline:'nearest'}); const tog = [...row.querySelectorAll('*')].find(e => e.children.length===0 && e.textContent.trim()==='+') || row; tog.click(); return (row.tagName + '.' + row.className + ' toggle=' + (tog ? tog.tagName + '.' + tog.className : 'none')); })()`));
    await sleep(1200);
    await evalJS(`(() => { const leaf = [...document.querySelectorAll('*')].find(e => e.children.length === 0 && /Dopamine D2 Receptor/i.test(e.textContent)); const row = leaf.closest('tr, [role=row], article, li, .row') || leaf; const r = row.getBoundingClientRect(); let sc = row.parentElement; while (sc && sc !== document.body) { const o = getComputedStyle(sc).overflowY; if ((o==='auto'||o==='scroll') && sc.scrollHeight > sc.clientHeight + 10) break; sc = sc.parentElement; } if (sc && sc !== document.body) { sc.scrollTop += r.top - sc.getBoundingClientRect().top - 8; } else { window.scrollBy(0, r.top - 120); } return true; })()`);
    await sleep(2000); await shot('ledger-row'); },
  async 'bench-mockup'() { await viewport(1920, 1080); await goto('http://localhost:4192/docs/superpowers/mockups/bench-v4/final-v5/index.html'); await sleep(5000); await shot('bench-mockup'); },
};

const run = only.length ? only : Object.keys(shots);
for (const name of run) { try { await shots[name](); } catch (e) { console.error('FAILED', name, e.message); } }
ws.close(); chrome.kill();
