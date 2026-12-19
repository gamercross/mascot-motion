// A headless Chrome driven over the DevTools protocol with Node's own WebSocket. No packages.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const PLACES = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', 'C:/Program Files/Google/Chrome/Application/chrome.exe'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function openChrome() {
  const bin = PLACES.find((p) => p && existsSync(p));
  if (!bin) throw new Error('Chrome not found. Set CHROME=/path/to/chrome');
  const dir = mkdtempSync(join(tmpdir(), 'mascot-motion-'));
  const proc = spawn(bin, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking', '--disable-sync', '--mute-audio', '--hide-scrollbars', '--force-color-profile=srgb', '--disable-lcd-text', '--disable-gpu-rasterization', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
  const portFile = join(dir, 'DevToolsActivePort');
  let port;
  for (let i = 0; i < 200 && !port; i++) { await wait(50); if (existsSync(portFile)) port = readFileSync(portFile, 'utf8').split('\n')[0]; }
  if (!port) { proc.kill(); throw new Error('Chrome did not start'); }
  const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const ws = new WebSocket(list.find((x) => x.type === 'page').webSocketDebuggerUrl);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let id = 0; const open = new Map(), errors = [], once = new Map();
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id) { const p = open.get(d.id); open.delete(d.id); d.error ? p.no(new Error(d.error.message)) : p.ok(d.result); return; }
    if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
    once.get(d.method)?.();
  };
  const send = (method, params = {}) => new Promise((ok, no) => { open.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__render = true' });
  return {
    send, evaluate, errors,
    async go(file, w, h) {
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
      const loaded = new Promise((r) => once.set('Page.loadEventFired', r));
      await send('Page.navigate', { url: pathToFileURL(resolve(file)).href });
      await loaded;
      await evaluate('(async()=>{await document.fonts.ready; await window.ready})()');
      if (errors.length) throw new Error(errors[0]);
    },
    seek: (t) => evaluate(`void window.seek(${t})`),
    async shot(format = 'png', quality) {
      const r = await send('Page.captureScreenshot', { format, quality, optimizeForSpeed: true });
      return Buffer.from(r.data, 'base64');
    },
    async close() {
      try { ws.close(); } catch {}
      const gone = new Promise((r) => proc.once('exit', r)); proc.kill(); await Promise.race([gone, wait(3000)]);
      try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch {}
    },
  };
}
