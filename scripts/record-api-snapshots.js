/**
 * Record baseline API response snapshots from the local tracker server.
 *
 * Prerequisites:
 *   1. MongoDB running with the seeded desensitized dataset (see docs/api-contract.md)
 *   2. Tracker server running on port 24763:
 *      node packages/tracker/start.js
 *
 * Usage:
 *   node scripts/record-api-snapshots.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');

const HOST = '127.0.0.1';
const PORT = 24763;
const outDir = path.join(__dirname, '..', 'tests', 'fixtures', 'expected', 'api');

const endpoints = [
  ['appInfo', '/appInfo'],
  ['settings', '/settings'],
  ['classes', '/classes'],
  ['projects', '/projects'],
  ['versions', '/versions'],
  ['tasks-doing', '/tasks?status=doing'],
  ['tasks-done', '/tasks?status=done'],
  ['tags', '/tags'],
  ['peoples', '/peoples'],
  ['goals', '/goals'],
  ['logs-day', '/logs?start=2015-08-01&end=2015-08-01'],
  ['logs-sum', '/logs?sum=true'],
  ['logs-group-classes', '/logs?group=classes&start=2015-08-01&end=2015-08-01'],
  ['logs-classify', '/classifyLogs?start=2015-08-01&end=2015-08-01'],
  ['stats-day', '/stats?start=2015-08-01&end=2015-08-01'],
  ['sleep-length', '/sleepLength?start=2015-08-01&end=2015-08-02'],
  ['sleep-periods', '/sleepPeriods?start=2015-08-01&end=2015-08-02'],
  ['affects', '/affects'],
  ['routine', '/routine?start=2015-08-01&end=2015-08-01'],
  ['check-log-content', '/checkLogContent?start=2015-08-01&end=2015-08-01'],
  ['calendars', '/calendars'],
  ['count-tasks-doing', '/countTasks?status=doing'],
  ['logs-group-classes-date', '/logs?date=2015-08-01&sum=true&group=classes'],
  ['logs-heatmap-sport', '/logs?sum=true&group=date.day&start=2015-01-01&end=2015-12-31&classes=SPR'],
  ['stats-year', '/stats?start=2015-01-01&end=2015-12-31'],
  ['classes-trend', '/classesTrend?start=2015-08-01&end=2015-08-01'],
  ['achieve-goal', '/achieveGoal?date=2015-08-01']
];

function canonicalize(name, body) {
  if ((name === 'logs-group-classes' || name === 'logs-group-classes-date' || name === 'logs-classify') && Array.isArray(body)) {
    return body.slice().sort((a, b) => JSON.stringify(a._id).localeCompare(JSON.stringify(b._id)));
  }
  return body;
}

function get(urlPath) {
  return new Promise((resolve, reject) => {
    const req = http.get({ host: HOST, port: PORT, path: urlPath, timeout: 15000 }, (res) => {
      let data = '';
      res.setEncoding('utf8');
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, body: data }));
    });
    req.on('timeout', () => { req.destroy(new Error('timeout')); });
    req.on('error', reject);
  });
}

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const manifest = {};
  for (const [name, urlPath] of endpoints) {
    if (name === 'affects') {
      const aff = await get('/affects');
      let affJson = {};
      try { affJson = JSON.parse(aff.body); } catch (e) {}
      const firstPositive = (affJson.P && affJson.P[0]) || (affJson.N && affJson.N[0]);
      if (firstPositive) {
        const rp = '/affectRecords?from=2015-08-01&to=2015-08-03&affectId=' + firstPositive._id;
        const rr = await get(rp);
        let rb; try { rb = JSON.parse(rr.body); } catch (e) { rb = rr.body; }
        fs.writeFileSync(path.join(outDir, 'affect-records.json'), JSON.stringify({ endpoint: rp, status: rr.status, body: rb }, null, 2) + '\n');
        manifest['affect-records'] = { endpoint: rp, status: rr.status };
        console.log('affect-records'.padEnd(22), rr.status, rp);
      }
    }
    const { status, body } = await get(urlPath);
    let parsed;
    try { parsed = JSON.parse(body); } catch (e) { parsed = body; }
    parsed = canonicalize(name, parsed);
    const snapshot = { endpoint: urlPath, status, body: parsed };
    fs.writeFileSync(path.join(outDir, name + '.json'), JSON.stringify(snapshot, null, 2) + '\n');
    manifest[name] = { endpoint: urlPath, status };
    console.log(name.padEnd(22), status, urlPath);
  }
  fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify({
    recordedAt: new Date().toISOString(),
    host: 'http://' + HOST + ':' + PORT,
    fixtureDate: '2015-08-01',
    endpoints: manifest
  }, null, 2) + '\n');
  console.log('snapshots written to', outDir);
})().catch(err => { console.error(err); process.exit(1); });
