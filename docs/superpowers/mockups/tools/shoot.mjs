#!/usr/bin/env node
/* Render a page in headless Chrome, screenshot it at one or more sizes, and optionally run
   scripted steps and the layout audit. No dependencies: Node 22+ (global WebSocket/fetch).

   node shoot.mjs <url-or-path> [options]
     --sizes 1440x900,1920x1080,375x812   viewports (default 1440x900)
     --wait 7000                          ms to wait after load before anything else
     --out <dir>                          where PNGs go (default ./shots)
     --prefix name                        file name prefix (default "shot")
     --full                               capture the full scroll height, not just the viewport
     --audit                              run tools/audit.js after the wait (and after each step that asks)
     --steps steps.json                   [{ "name": "dose50", "js": "...", "wait": 1200, "shot": true, "audit": true }]
     --reduced-motion                     emulate prefers-reduced-motion: reduce
     --zoom 2                             deviceScaleFactor (crisper crops of figures)
     --clip x,y,w,h                       screenshot only this CSS-pixel rectangle

   Prints one JSON object: { shots: [...paths], audits: { "<size>[:step]": {...} }, console: [...errors] } */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CHROME = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(p => fs.existsSync(p));

const argv = process.argv.slice(2);
const opt = { sizes: '1440x900', wait: 7000, out: 'shots', prefix: 'shot', zoom: 1 };
let target = null;
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (!a.startsWith('--')) { target = a; continue; }
  const k = a.slice(2);
  if (['full', 'audit', 'reduced-motion'].includes(k)) opt[k] = true;
  else opt[k] = argv[++i];
}
if (!target) { console.error('usage: node shoot.mjs <url-or-path> [--sizes WxH,...] [--wait ms] [--out dir] [--audit] [--steps file]'); process.exit(2); }
const url = /^[a-z]+:\/\//i.test(target) ? target : pathToFileURL(path.resolve(target)).href;
const sizes = String(opt.sizes).split(',').map(s => s.trim().split('x').map(Number));
const steps = opt.steps ? JSON.parse(fs.readFileSync(opt.steps, 'utf8')) : [];
const auditSrc = fs.readFileSync(path.join(HERE, 'audit.js'), 'utf8');
fs.mkdirSync(opt.out, { recursive: true });

const sleep = ms => new Promise(r => setTimeout(r, ms));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'shoot-'));
const proc = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
  '--allow-file-access-from-files', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank',
], { stdio: 'ignore' });

async function main() {
  let port;
  for (let i = 0; i < 150 && !port; i++) {
    try { port = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim(); } catch { await sleep(100); }
  }
  if (!port) throw new Error('Chrome did not open a debugging port');
  const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const ws = new WebSocket(pages.find(p => p.type === 'page').webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pending = new Map(); const listeners = new Set();
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); }
    else listeners.forEach(f => f(m));
  };
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  const once = method => new Promise(res => { const f = m => { if (m.method === method) { listeners.delete(f); res(m.params); } }; listeners.add(f); });

  const consoleErrors = [];
  listeners.add(m => {
    if (m.method === 'Runtime.exceptionThrown') consoleErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') consoleErrors.push(m.params.args.map(a => a.value ?? a.description).join(' '));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') consoleErrors.push(m.params.entry.text + ' ' + (m.params.entry.url || ''));
  });
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');

  const evaluate = async expr => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  const shoot = async name => {
    const params = { format: 'png' };
    if (opt.clip) { const [x, y, w, h] = opt.clip.split(',').map(Number); params.clip = { x, y, width: w, height: h, scale: 1 }; }
    else if (opt.full) {
      const m = await send('Page.getLayoutMetrics');
      params.clip = { x: 0, y: 0, width: m.cssContentSize.width, height: m.cssContentSize.height, scale: 1 };
      params.captureBeyondViewport = true;
    }
    const { data } = await send('Page.captureScreenshot', params);
    const file = path.resolve(opt.out, `${opt.prefix}-${name}.png`);
    fs.writeFileSync(file, Buffer.from(data, 'base64'));
    return file;
  };

  const out = { url, shots: [], audits: {}, console: consoleErrors };
  for (const [w, h] of sizes) {
    const tag = `${w}x${h}`;
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: Number(opt.zoom), mobile: w < 600 });
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: opt['reduced-motion'] ? 'reduce' : 'no-preference' }] });
    const loaded = once('Page.loadEventFired');
    await send('Page.navigate', { url });
    await loaded;
    await sleep(Number(opt.wait));
    await evaluate('document.fonts ? document.fonts.ready.then(()=>1) : 1');
    out.shots.push(await shoot(tag));
    if (opt.audit) out.audits[tag] = await evaluate(auditSrc);
    for (const s of steps) {
      if (s.js) await evaluate(`(async()=>{${s.js}})()`);
      await sleep(s.wait ?? 800);
      if (s.shot !== false) out.shots.push(await shoot(`${tag}-${s.name}`));
      if (s.audit) out.audits[`${tag}:${s.name}`] = await evaluate(auditSrc);
      if (s.read) out.audits[`${tag}:${s.name}:read`] = await evaluate(`(async()=>{${s.read}})()`);
    }
  }
  ws.close();
  return out;
}

main()
  .then(o => { console.log(JSON.stringify(o, null, 1)); })
  .catch(e => { console.error('shoot failed:', e.message); process.exitCode = 1; })
  .finally(() => { try { proc.kill(); } catch {} setTimeout(() => { try { fs.rmSync(profile, { recursive: true, force: true }); } catch {} }, 600); });
