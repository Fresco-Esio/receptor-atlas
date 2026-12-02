// Screenshots of the second Cabinet draft with headless Chrome over the DevTools protocol.
//   node docs/superpowers/mockups/catalogue-v2/shoot.mjs [name ...]
// Needs the mockups served on 4192 (the bench-arrange server in .claude/launch.json).
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, 'shots');
const URL = 'http://localhost:4192/docs/superpowers/mockups/catalogue-v2/index.html';
const PORT = 9335;
const only = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));

const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(os.tmpdir(), 'cabinet2-shoot-profile')}`,
  '--hide-scrollbars', '--no-first-run', '--disable-gpu', 'about:blank'], { stdio: 'ignore' });
let targets;
for (let i = 0; i < 50 && !targets; i++) { try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); } catch { await sleep(200); } }
const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map(); const listeners = [];
ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } else if (m.method) listeners.forEach(l => l(m)); };
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const once = method => new Promise(res => { const l = m => { if (m.method === method) { listeners.splice(listeners.indexOf(l), 1); res(m.params); } }; listeners.push(l); });
const js = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
await send('Page.enable'); await send('Runtime.enable');

const viewport = (w, h) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1.5, mobile: false });
async function goto(hash = '') { const l = once('Page.loadEventFired'); await send('Page.navigate', { url: URL + '?' + Date.now() + hash }); await l; await js('document.fonts.ready.then(()=>true)'); await sleep(hash ? 4200 : 1200); }
async function shot(name) { const { data } = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(data, 'base64')); console.log('shot', name); }
async function point(expr, at = 'center') {
  const b = await js(`(() => { const el = ${expr}; if (!el) return null; const r0 = el.getBoundingClientRect(); if (r0.top < 120 || r0.bottom > innerHeight - 20) el.scrollIntoView({block:'center'}); const r = el.getBoundingClientRect(); return {x: r.x + r.width/2, y: ${at === 'top' ? 'r.y + 4' : 'r.y + r.height/2'}}; })()`);
  if (!b) throw new Error('missing ' + expr); return b;
}
async function move(expr, at) { const b = await point(expr, at); await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: b.x, y: b.y }); return b; }
async function click(expr) { const b = await move(expr); for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: b.x, y: b.y, button: 'left', clickCount: 1 }); await sleep(500); }
const toEl = async (expr, offset = 0) => { await js(`(() => { document.documentElement.style.scrollBehavior='auto'; const el = ${expr}; scrollTo(0, el.getBoundingClientRect().top + scrollY - ${offset}); return true; })()`); await sleep(3600); };
const key = async (k, text) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, text }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k }); };
const type = async t => { for (const ch of t) { await key(ch, ch); await sleep(40); } };
const W = async (w = 1440, h = 900) => viewport(w, h);

const shots = {
  async '01-title'() { await W(); await goto(); await sleep(1500); await shot('01-title'); },
  async '02-hall'() { await W(); await goto(); await toEl(`document.getElementById('hall-sga')`, 60); await shot('02-hall'); },
  async '03-drawers'() { await W(); await goto(); await toEl(`document.querySelector('#hall-sga .drawers')`, 0); await move(`document.querySelector('.drawer[data-slug="quetiapine"] .memb')`); await sleep(400); await shot('03-drawers'); },
  async '04-specimen'() { await W(); await goto('#m/aripiprazole'); await shot('04-specimen'); },
  async '05-hold'() { await W(); await goto('#m/aripiprazole'); await toEl(`document.querySelector('.hold')`, 0); await shot('05-hold'); },
  async '06-provenance'() { await W(); await goto('#m/aripiprazole'); await toEl(`document.querySelector('.provenance')`, 160); await shot('06-provenance'); },
  async '07-compare'() { await W(); await goto('#m/aripiprazole/with/haloperidol'); await shot('07-compare'); },
  async '08-target'() { await W(); await goto('#t/dopamine_d2'); await shot('08-target'); },
  async '09-target-roll'() { await W(); await goto('#t/dopamine_d2'); await toEl(`document.querySelector('.chandelier')`, 40); await shot('09-target-roll'); },
  async '10-index'() { await W(); await goto('#m/diazepam'); await click(`document.getElementById('indexTab')`); await type('ola'); await sleep(700); await shot('10-index'); },
  async '11-search'() { await W(); await goto(); await click(`document.getElementById('find')`); await type('cl'); await sleep(500); await shot('11-search'); },
  async '12-wide'() { await W(1920, 1080); await goto(); await sleep(800); await shot('12-wide'); },
  async '13-wide-drawers'() { await W(1920, 1080); await goto(); await toEl(`document.querySelector('#hall-ssri .drawers')`, 120); await shot('13-wide-drawers'); },
  async '14-wide-specimen'() { await W(1920, 1080); await goto('#m/clozapine'); await shot('14-wide-specimen'); },
  async '15-states'() { await W(); await goto('#t/serotonin_5ht2a'); await toEl(`document.querySelector('.states')`, 60); await shot('15-states'); },
  async '16-small'() { await W(1280, 720); await goto('#m/risperidone'); await shot('16-small'); },
  async '17-gaba'() { await W(); await goto('#m/diazepam'); await toEl(`document.querySelector('.hold')`, 0); await shot('17-gaba'); },
  async '18-sert'() { await W(); await goto('#m/sertraline'); await toEl(`document.querySelector('.hold')`, 0); await shot('18-sert'); },
  async '19-note'() { await W(); await goto('#m/pindolol'); await goto('#m/aripiprazole'); await toEl(`document.querySelector('.hold')`, 0); await click(`document.querySelector('.hold .term')`); await shot('19-note'); },
};
try { for (const [name, fn] of Object.entries(shots)) if (!only.length || only.some(o => name.startsWith(o))) await fn(); }
finally { ws.close(); chrome.kill(); }
