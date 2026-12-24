/**
 * Smoke-test the rewritten frontend: visit all pages with Edge headless (CDP),
 * capture screenshots + console errors. Requires the dev server (or any host of frontend/dist)
 * and the tracker API to be running.
 *
 * Usage: node scripts/smoke-new-frontend.js
 * Env: LTT_WEB_BASE (default http://localhost:5173), EDGE_PATH
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { spawn, execFileSync } = require('child_process');

const BASE = process.env.LTT_WEB_BASE || 'http://localhost:5173';
const EDGE = process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = 9224;
const outDir = path.join(__dirname, '..', 'docs', 'new-frontend-screenshots');

const pages = [
  ['dashboard', '/dashboard'],
  ['reports-overview', '/reports/overview'],
  ['reports-annual', '/reports/annual'],
  ['logs', '/logs'],
  ['projects', '/projects'],
  ['tasks', '/tasks'],
  ['log-editor', '/logEditor/2015-08-01'],
  ['affects', '/affects'],
  ['goals', '/goals'],
  ['calendar', '/calendar'],
  ['routine', '/routine'],
  ['lab', '/lab'],
  ['log-check', '/logCheck'],
  ['settings', '/settings'],
  ['page-404', '/this-route-does-not-exist']
];

function getJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let d = '';
      res.on('data', (c) => (d += c));
      res.on('end', () => {
        try { resolve(JSON.parse(d)); } catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ltt-smoke-'));
  const edge = spawn(EDGE, [
    '--headless=new', '--disable-gpu', '--no-sandbox',
    '--remote-debugging-port=' + PORT,
    '--user-data-dir=' + profileDir,
    '--window-size=1440,900',
    'about:blank'
  ], { stdio: 'ignore' });

  try {
    let targets = null;
    for (let i = 0; i < 40; i++) {
      try {
        targets = await getJson('http://127.0.0.1:' + PORT + '/json/list');
        if (targets && targets.some((t) => t.type === 'page')) break;
      } catch (e) { /* retry */ }
      await sleep(300);
    }
    if (!targets) throw new Error('Edge remote debugging not available');
    const target = targets.find((t) => t.type === 'page');
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });

    let nextId = 0;
    const pending = new Map();
    let consoleErrors = [];
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        const d = msg.params.exceptionDetails;
        consoleErrors.push('EXCEPTION: ' + d.text + (d.exception && d.exception.description ? ' ' + d.exception.description.split('\n')[0] : ''));
      } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        consoleErrors.push('CONSOLE ERROR: ' + msg.params.args.map((a) => a.value || a.description || '').join(' ').slice(0, 300));
      }
    };
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const id = ++nextId;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
    const evalJs = async (expression) => {
      const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      return res && res.result ? res.result.value : undefined;
    };

    await send('Runtime.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

    const manifest = [];
    for (const [name, route] of pages) {
      consoleErrors = [];
      await send('Page.navigate', { url: BASE + '/#' + route });
      let ready = false;
      for (let i = 0; i < 40; i++) {
        await sleep(350);
        const state = await evalJs(`(function(){
          var root = document.getElementById('root');
          var text = root ? root.innerText : '';
          var loading = document.querySelector('.state-view .spinner');
          return JSON.stringify({ len: text.length, loading: !!loading, text: text.slice(0,80) });
        })()`);
        if (state) {
          const s = JSON.parse(state);
          if (s.len > 80) { ready = true; break; }
        }
      }
      await sleep(600);
      const shot = await send('Page.captureScreenshot', { format: 'png' });
      const file = name + '.png';
      fs.writeFileSync(path.join(outDir, file), Buffer.from(shot.data, 'base64'));
      const infoRaw = await evalJs(`(function(){
        var root = document.getElementById('root');
        return JSON.stringify({ text: root ? root.innerText.slice(0, 160) : '', hash: location.hash });
      })()`);
      const info = infoRaw ? JSON.parse(infoRaw) : {};
      manifest.push({ name, route, ready, screenshot: file, consoleErrors: consoleErrors.slice(0, 10), info });
      console.log(name.padEnd(18), ready ? 'READY' : 'NOT-READY', 'errors=' + consoleErrors.length, route);
    }
    fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify({ capturedAt: new Date().toISOString(), base: BASE, pages: manifest }, null, 2) + '\n');
    ws.close();
  } finally {
    try { execFileSync('taskkill', ['/PID', String(edge.pid), '/T', '/F'], { stdio: 'ignore' }); } catch (e) { /* ignore */ }
    try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch (e) { /* ignore */ }
  }
})().catch((err) => { console.error(err); process.exit(1); });
