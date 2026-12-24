/**
 * Capture baseline screenshots + console errors for key pages against a running server.
 *
 * Prerequisite: tracker server serving the app at http://localhost:24763 (or set LTT_BASE_URL).
 * Usage: node scripts/capture-baseline-pages.js
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { spawn, execFileSync } = require('child_process');

const BASE = process.env.LTT_BASE_URL || 'http://localhost:24763';
const EDGE = process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = 9222;
const outDir = path.join(__dirname, '..', 'docs', 'baseline-screenshots');

const pages = [
  ['dashboard', '/dashboard'],
  ['reports', '/reports/overview'],
  ['logs', '/logs'],
  ['projects', '/projects'],
  ['project-manage', '/projectManage'],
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

function httpGetJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => { try { resolve(JSON.parse(d)); } catch (e) { reject(e); } });
    }).on('error', reject);
  });
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ltt-edge-walk-'));
  const edge = spawn(EDGE, [
    '--headless=new', '--disable-gpu', '--no-sandbox',
    '--remote-debugging-port=' + PORT,
    '--user-data-dir=' + profileDir,
    '--window-size=1280,800',
    'about:blank'
  ], { stdio: 'ignore' });

  try {
    let targets = null;
    for (let i = 0; i < 40; i++) {
      try {
        targets = await httpGetJson('http://127.0.0.1:' + PORT + '/json/list');
        if (targets && targets.some(t => t.type === 'page')) break;
      } catch (e) { /* retry */ }
      await sleep(300);
    }
    if (!targets) throw new Error('Edge remote debugging not available');
    const target = targets.find(t => t.type === 'page');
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
        consoleErrors.push('CONSOLE ERROR: ' + msg.params.args.map(a => a.value || a.description || '').join(' ').slice(0, 300));
      } else if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
        consoleErrors.push('LOG ERROR: ' + msg.params.entry.text.slice(0, 300));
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
    await send('Log.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });

    const manifest = [];
    for (const [name, route] of pages) {
      consoleErrors = [];
      const url = BASE + '/index.html#' + route;
      await send('Page.navigate', { url });
      // Wait for app to finish loading and render route content
      let ready = false;
      for (let i = 0; i < 50; i++) {
        await sleep(400);
        const state = await evalJs(`(function(){
          var msg = document.querySelector('.appStartingMsg');
          var hidden = !msg || getComputedStyle(msg).display === 'none' || getComputedStyle(msg).opacity === '0';
          var app = document.getElementById('app-container');
          return JSON.stringify({hidden: hidden, len: app ? app.innerHTML.length : 0, text: document.body.innerText.slice(0,200)});
        })()`);
        if (state) {
          const s = JSON.parse(state);
          if (s.hidden && s.len > 500) { ready = true; break; }
        }
      }
      await sleep(1200);
      const infoRaw = await evalJs(`(function(){
        var app = document.getElementById('app-container');
        return JSON.stringify({
          title: document.title,
          hash: location.hash,
          appHtmlLength: app ? app.innerHTML.length : 0,
          text: (app ? app.innerText : '').slice(0, 300)
        });
      })()`);
      const shot = await send('Page.captureScreenshot', { format: 'png' });
      const file = name + '.png';
      fs.writeFileSync(path.join(outDir, file), Buffer.from(shot.data, 'base64'));
      const info = infoRaw ? JSON.parse(infoRaw) : {};
      manifest.push({ name, route, url, ready, screenshot: file, consoleErrors: consoleErrors.slice(0, 10), info });
      console.log(name.padEnd(16), ready ? 'READY' : 'NOT-READY', 'errors=' + consoleErrors.length, route);
    }
    fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify({
      capturedAt: new Date().toISOString(),
      base: BASE,
      pages: manifest
    }, null, 2) + '\n');
    ws.close();
  } finally {
    try { execFileSync('taskkill', ['/PID', String(edge.pid), '/T', '/F'], { stdio: 'ignore' }); } catch (e) { /* ignore */ }
    try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch (e) { /* ignore */ }
  }
})().catch(err => { console.error(err); process.exit(1); });
