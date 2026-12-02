// Headless Chrome over the DevTools protocol, with a screencast recorder.
// Shared by record.mjs (the site clips) and render.mjs (the finished film).
// Needs Node 22+ (global WebSocket) and ffmpeg on PATH.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';

export async function launch({ width = 1920, height = 1080, port = 9334 } = {}) {
  const profile = path.join(os.tmpdir(), 'atlas-tour-film-profile');
  const chrome = spawn(CHROME, [
    '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    `--window-size=${width},${height}`, '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
    '--autoplay-policy=no-user-gesture-required', '--disable-gpu', 'about:blank',
  ], { stdio: 'ignore' });

  let targets;
  for (let i = 0; i < 50 && !targets; i++) {
    try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await sleep(200); }
  }
  if (!targets) { chrome.kill(); throw new Error('chrome did not start'); }
  const page = targets.find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let id = 0; const pending = new Map(); const listeners = new Set();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); }
    else if (m.method) for (const l of listeners) l(m);
  };
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  const once = (method) => new Promise(res => { const l = (m) => { if (m.method === method) { listeners.delete(l); res(m.params); } }; listeners.add(l); });
  const on = (method, fn) => { const l = (m) => { if (m.method === method) fn(m.params); }; listeners.add(l); return () => listeners.delete(l); };

  const evalJS = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error('page error: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result.value;
  };

  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });

  // Navigation goes through about:blank so a hash-only change still fires a load event.
  async function goto(url) {
    let loaded = once('Page.loadEventFired'); await send('Page.navigate', { url: 'about:blank' }); await loaded;
    loaded = once('Page.loadEventFired'); await send('Page.navigate', { url }); await loaded;
    await evalJS('document.fonts.ready.then(() => true)');
  }

  // ---- the drawn pointer: a ring that follows real mouse events ----
  const CURSOR_JS = `(() => {
    if (document.getElementById('__cur')) return;
    const s = document.createElement('style');
    s.textContent = '#__cur{position:fixed;left:0;top:0;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;border:2px solid oklch(93% 0.012 85);box-shadow:0 0 0 1.5px oklch(14% 0.01 75 / .8), 0 2px 10px oklch(0% 0 0 / .5);pointer-events:none;z-index:2147483647;transition:transform .08s linear, width .15s, height .15s, margin .15s, background-color .15s;will-change:transform}#__cur::after{content:"";position:absolute;left:50%;top:50%;width:5px;height:5px;margin:-2.5px 0 0 -2.5px;border-radius:50%;background:oklch(66% 0.17 35)}#__cur.down{width:18px;height:18px;margin:-9px 0 0 -9px;background:oklch(66% 0.17 35 / .35)}';
    document.head.appendChild(s);
    const c = document.createElement('div'); c.id = '__cur'; c.style.transform = 'translate(960px,540px)'; document.body.appendChild(c);
    const put = e => { c.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)'; };
    document.addEventListener('mousemove', put, true);
    document.addEventListener('mousedown', e => { put(e); c.classList.add('down'); }, true);
    document.addEventListener('mouseup', e => { put(e); c.classList.remove('down'); }, true);
  })()`;
  let pos = { x: width / 2, y: height / 2 };
  async function cursor() { await evalJS(CURSOR_JS); await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pos.x, y: pos.y }); }

  const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  async function moveTo(x, y, ms = 600) {
    const from = { ...pos }; const steps = Math.max(2, Math.round(ms / 16));
    for (let i = 1; i <= steps; i++) {
      const t = ease(i / steps);
      pos = { x: from.x + (x - from.x) * t, y: from.y + (y - from.y) * t };
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pos.x, y: pos.y });
      await sleep(16);
    }
  }
  async function click(x, y, ms = 600) {
    await moveTo(x, y, ms); await sleep(120);
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await sleep(90);
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  }
  // Centre of the first element the page-side expression returns, or null.
  async function centre(expr, dx = 0, dy = 0) {
    const r = await evalJS(`(() => { const el = ${expr}; if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height, left: r.x, top: r.y }; })()`);
    return r ? { ...r, x: r.x + dx, y: r.y + dy } : null;
  }
  async function type(text, perKey = 90) {
    for (const ch of text) { await send('Input.insertText', { text: ch }); await sleep(perKey); }
  }

  // ---- recorder ----
  let rec = null;
  async function startRec(name, framesRoot) {
    const dir = path.join(framesRoot, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    rec = { name, dir, frames: [], off: null };
    rec.off = on('Page.screencastFrame', (p) => {
      const n = rec.frames.length; const file = path.join(dir, `f${String(n).padStart(6, '0')}.jpg`);
      fs.writeFileSync(file, Buffer.from(p.data, 'base64'));
      rec.frames.push({ file, t: Date.now() });
      send('Page.screencastFrameAck', { sessionId: p.sessionId }).catch(() => {});
    });
    await send('Page.startScreencast', { format: 'jpeg', quality: 82, maxWidth: width, maxHeight: height, everyNthFrame: 1 });
  }
  async function stopRec(outFile, { fps = 30, codec = 'h264' } = {}) {
    const stopT = Date.now();
    await send('Page.stopScreencast'); rec.off();
    const { frames, dir, name } = rec; rec = null;
    if (!frames.length) throw new Error('no frames recorded for ' + name);
    const lines = [];
    for (let i = 0; i < frames.length; i++) {
      const next = i + 1 < frames.length ? frames[i + 1].t : stopT;
      lines.push(`file '${frames[i].file.replace(/\\/g, '/')}'`, `duration ${Math.max(0.001, (next - frames[i].t) / 1000).toFixed(3)}`);
    }
    lines.push(`file '${frames[frames.length - 1].file.replace(/\\/g, '/')}'`);
    const list = path.join(dir, 'list.txt'); fs.writeFileSync(list, lines.join('\n'));
    const vcodec = codec === 'vp9' ? ['-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '32', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '4']
                                   : ['-c:v', 'libx264', '-preset', 'fast', '-crf', '19', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'];
    const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-vf', `fps=${fps},scale=${width}:${height}:flags=lanczos`, ...vcodec, outFile], { stdio: 'inherit' });
    if (r.status !== 0) throw new Error('ffmpeg failed for ' + name);
    const secs = (stopT - frames[0].t) / 1000;
    fs.rmSync(dir, { recursive: true, force: true });
    return { frames: frames.length, seconds: secs, fps: frames.length / secs };
  }

  async function close() { try { ws.close(); } catch {} chrome.kill(); }
  return { send, once, on, evalJS, goto, cursor, moveTo, click, centre, type, startRec, stopRec, close, width, height };
}

// Page-side helpers, inlined into evaluate() calls.
export const PAGE = {
  // Smoothly scroll a scroller (or the window when expr is 'window') to a y over ms.
  scrollTo: (expr, y, ms) => `(() => new Promise(done => { const sc = ${expr === 'window' ? 'document.scrollingElement' : expr}; const from = sc.scrollTop; const t0 = performance.now(); const ease = t => t < .5 ? 2*t*t : 1 - Math.pow(-2*t+2, 2)/2; (function step(now) { const t = Math.min(1, (now - t0) / ${ms}); sc.scrollTop = from + (${y} - from) * ease(t); if (t < 1) requestAnimationFrame(step); else done(true); })(t0); }))()`,
  // Scroll the window so an element's top sits at `offset` px from the viewport top.
  scrollElTo: (expr, offset, ms) => `(() => new Promise(done => { const el = ${expr}; if (!el) { done('missing'); return; } const target = Math.max(0, el.getBoundingClientRect().top + document.scrollingElement.scrollTop - ${offset}); const sc = document.scrollingElement; const from = sc.scrollTop; const t0 = performance.now(); const ease = t => t < .5 ? 2*t*t : 1 - Math.pow(-2*t+2, 2)/2; (function step(now) { const t = Math.min(1, (now - t0) / ${ms}); sc.scrollTop = from + (target - from) * ease(t); if (t < 1) requestAnimationFrame(step); else done(true); })(t0); }))()`,
  // The nearest scrollable ancestor of an element (or the document scroller).
  scroller: (expr) => `(() => { let el = (${expr}); if (!el) return null; let sc = el.parentElement; while (sc && sc !== document.body) { const o = getComputedStyle(sc).overflowY; if ((o === 'auto' || o === 'scroll') && sc.scrollHeight > sc.clientHeight + 10) return sc; sc = sc.parentElement; } return document.scrollingElement; })()`,
  byText: (sel, text, exact = false) => `(() => { const t = ${JSON.stringify(text.toLowerCase())}; const ok = e => { const s = (e.textContent || '').trim().toLowerCase(); return ${exact ? 's === t' : 's.includes(t)'}; }; const els = [...document.querySelectorAll(${JSON.stringify(sel)})].filter(ok); return els.find(e => ![...e.children].some(ok)) || els[0] || null; })()`,
  leaf: (text) => `[...document.querySelectorAll('body *')].find(e => e.children.length === 0 && (e.textContent || '').trim().toLowerCase() === ${JSON.stringify(text.toLowerCase())}) || null`,
  // The same, but only inside `scope` (a selector): the Catalogue repeats agent names in its legend.
  leafIn: (scope, text) => `[...document.querySelectorAll(${JSON.stringify(scope + ' *')})].find(e => e.children.length === 0 && (e.textContent || '').trim().toLowerCase() === ${JSON.stringify(text.toLowerCase())}) || null`,
};
