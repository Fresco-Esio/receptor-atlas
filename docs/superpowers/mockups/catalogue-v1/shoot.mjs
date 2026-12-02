// Screenshots of the catalogue study with headless Chrome over the DevTools protocol.
//   node docs/superpowers/mockups/catalogue-v1/shoot.mjs [name ...]
// Needs the mockups served on 4192 (the bench-arrange server in .claude/launch.json).
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, 'shots');
const URL = 'http://localhost:4192/docs/superpowers/mockups/catalogue-v1/index.html';
const PORT = 9334;
const only = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));

const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(os.tmpdir(), 'catalogue-shoot-profile')}`,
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
async function goto() { const l = once('Page.loadEventFired'); await send('Page.navigate', { url: URL + '?' + Date.now() }); await l; await js('document.fonts.ready.then(()=>true)'); await sleep(400); }
async function shot(name) { const { data } = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(data, 'base64')); console.log('shot', name); }
async function point(expr, at = 'center') {
  const b = await js(`(() => { const el = ${expr}; if (!el) return null; const r0 = el.getBoundingClientRect(); if (r0.top < 120 || r0.bottom > innerHeight - 20) el.scrollIntoView({block:'center'}); const r = el.getBoundingClientRect(); return {x: r.x + r.width/2, y: ${at === 'top' ? 'r.y + 4' : 'r.y + r.height/2'}}; })()`);
  if (!b) throw new Error('missing ' + expr); return b;
}
async function move(expr, at) { const b = await point(expr, at); await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: b.x, y: b.y }); return b; }
async function click(expr) { const b = await move(expr); for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: b.x, y: b.y, button: 'left', clickCount: 1 }); await sleep(500); }
const row = name => `document.querySelector('.row[data-a="${name}"]')`;
const scrollTo = async (expr, offset = 160) => { await js(`(() => { const el = ${expr}; scrollTo(0, el.getBoundingClientRect().top + scrollY - ${offset}); return true; })()`); await sleep(300); };

const shots = {
  async '1-register'() { await viewport(1440, 900); await goto(); await shot('1-register'); },
  async '2-register-wide'() { await viewport(1920, 1080); await goto(); await scrollTo(`document.querySelectorAll('.group')[3]`, 60); await shot('2-register-wide'); },
  async '3-hover'() { await viewport(1440, 900); await goto(); await scrollTo(row('Risperidone'), 300);
    await move(`${row('Risperidone')}.querySelector('.slot[data-t="3"]')`); await sleep(250); await shot('3-hover'); },
  async '4-entry'() { await viewport(1440, 900); await goto(); await scrollTo(row('Quetiapine'), 120); await click(row('Quetiapine'));
    await scrollTo(row('Quetiapine'), 110); await shot('4-entry'); },
  async '5-compare'() { await viewport(1440, 900); await goto(); await scrollTo(row('Haloperidol'), 120); await click(row('Haloperidol'));
    await click(`document.querySelector('[data-do="pin"]')`); await click(row('Aripiprazole')); await scrollTo(row('Aripiprazole'), 110); await shot('5-compare'); },
  async '6-target'() { await viewport(1440, 900); await goto(); await click(`document.querySelector('.t-head[data-t="3"]')`); await sleep(700);
    await js('scrollTo(0, document.getElementById("register").getBoundingClientRect().top + scrollY - 10); true'); await sleep(300); await shot('6-target'); },
  async '7-target-rows'() { await viewport(1440, 900); await goto(); await click(`document.querySelector('.t-head[data-t="3"]')`); await sleep(700);
    await scrollTo(`document.querySelector('.rows .row')`, 80); await shot('7-target-rows'); },
  async '8-note'() { await viewport(1440, 900); await goto(); await scrollTo(row('Aripiprazole'), 120); await click(row('Aripiprazole'));
    await scrollTo(row('Aripiprazole'), 110); await click(`document.querySelector('.drawer .read .term')`); await sleep(200); await shot('8-note'); },
};
try { for (const [name, fn] of Object.entries(shots)) if (!only.length || only.includes(name)) await fn(); }
finally { ws.close(); chrome.kill(); }
