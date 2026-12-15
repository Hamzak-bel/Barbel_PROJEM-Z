/* Minimal Chrome DevTools Protocol driver for the UI checks: no extra packages (Node 22+ has WebSocket).
   Starts Edge or Chrome headless with a fresh, extension-free profile. */
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BROWSERS = [
  process.env.UI_BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
].filter(Boolean);

export async function launch({ port = 9333, headless = true } = {}) {
  const exe = BROWSERS.find(path => existsSync(path));
  if (!exe) throw new Error('Edge/Chrome not found; set UI_BROWSER.');
  const profile = mkdtempSync(join(tmpdir(), 'barbel-ui-'));
  const proc = spawn(exe, [
    `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', '--disable-sync', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    ...(headless ? ['--headless=new'] : []), '--window-size=1366,900', 'about:blank',
  ], { stdio: 'ignore' });
  let target;
  for (let i = 0; i < 50 && !target; i++) {
    await new Promise(r => setTimeout(r, 200));
    try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page'); } catch { /* not up yet */ }
  }
  if (!target) throw new Error('Browser did not start.');
  const page = await connect(target.webSocketDebuggerUrl);
  // The temporary profile folder (%TEMP%\barbel-ui-*) is left in place; delete it by hand when no longer needed.
  page.profile = profile;
  page.close = async () => {
    if (page.logs.some(entry => entry.kind === 'exception' || /status of 5\d\d\b/.test(entry.text))) {
      console.error('Browser check failed: uncaught exception or HTTP 5xx.');
      process.exitCode = 1;
    }
    try { page.ws.close(); } catch {}
    proc.kill();
  };
  return page;
}

async function connect(url) {
  const ws = new WebSocket(url);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let id = 0;
  const pending = new Map();
  const listeners = [];
  const logs = [];
  ws.onmessage = ({ data }) => {
    const msg = JSON.parse(data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
    } else if (msg.method) listeners.forEach(fn => fn(msg));
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const n = ++id; pending.set(n, { resolve, reject }); ws.send(JSON.stringify({ id: n, method, params }));
  });
  listeners.push(({ method, params }) => {
    if (method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(params.type))
      logs.push({ kind: params.type, text: params.args.map(a => a.value ?? a.description ?? '').join(' ') });
    if (method === 'Runtime.exceptionThrown')
      logs.push({ kind: 'exception', text: params.exceptionDetails.exception?.description || params.exceptionDetails.text });
    if (method === 'Log.entryAdded' && params.entry.level === 'error')
      logs.push({ kind: 'log', text: `${params.entry.text} ${params.entry.url || ''}` });
  });
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
  // Headless windows are never focused; without this, focus/blur events would not fire.
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });

  const page = {
    ws, send, logs,
    async goto(url) {
      const loaded = new Promise(resolve => { const fn = m => { if (m.method === 'Page.loadEventFired') { listeners.splice(listeners.indexOf(fn), 1); resolve(); } }; listeners.push(fn); });
      await send('Page.navigate', { url }); await loaded;
    },
    async eval(expression) {
      const r = await send('Runtime.evaluate', { expression: `(async () => { ${expression} })()`, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    async waitFor(expression, timeout = 10000, label = expression) {
      const end = Date.now() + timeout;
      while (Date.now() < end) {
        try { if (await page.eval(`return Boolean(${expression});`)) return; } catch { /* page navigating */ }
        await new Promise(r => setTimeout(r, 100));
      }
      throw new Error(`timeout: ${label}`);
    },
    async size(width, height, mobile = false) {
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
      if (mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
      else await send('Emulation.setTouchEmulationEnabled', { enabled: false });
    },
    async shot(file) {
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(file, Buffer.from(data, 'base64'));
    },
    async key(key, code = key, text) {
      const base = { key, code, windowsVirtualKeyCode: { Enter: 13, Escape: 27, KeyW: 87, KeyD: 68, Tab: 9 }[code] ?? 0 };
      await send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', ...base, ...(text ? { text } : {}) });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
    },
    async hold(code, ms) {
      const base = { key: code.replace('Key', '').toLowerCase(), code, windowsVirtualKeyCode: { KeyW: 87, KeyD: 68 }[code] };
      await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base });
      await new Promise(r => setTimeout(r, ms));
      await send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
    },
    async typeText(text) { await send('Input.insertText', { text }); },
  };
  return page;
}

/* Page-side helpers, injected with page.eval(HELPERS + ...). Setting values goes through the native
   setter so React's onChange sees the change. */
export const HELPERS = `
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const byText = (sel, text) => $$(sel).find(e => e.textContent.trim().includes(text));
  const setValue = (el, value) => {
    const proto = el.tagName === 'SELECT' ? HTMLSelectElement.prototype : el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
    el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const fill = (form, values) => { for (const [name, value] of Object.entries(values)) { const el = form.elements[name]; el.focus(); setValue(el, value); el.blur(); } };
  const visible = el => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const overlap = (a, b) => { const r = a.getBoundingClientRect(), s = b.getBoundingClientRect(); return !(r.right <= s.left || s.right <= r.left || r.bottom <= s.top || s.bottom <= r.top); };
`;
