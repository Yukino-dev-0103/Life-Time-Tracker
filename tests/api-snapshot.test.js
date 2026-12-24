'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

const apiDir = path.join(__dirname, 'fixtures', 'expected', 'api');
const manifestPath = path.join(apiDir, 'manifest.json');
const ENABLED = process.env.LTT_API_SNAPSHOT === '1';
const SKIP_ENDPOINTS = new Set(['achieve-goal']); // achieve-goal 会写入并随调用状态变化，不参与严格快照对比

function canonicalize(name, body) {
    if ((name === 'logs-group-classes' || name === 'logs-group-classes-date' || name === 'logs-classify') && Array.isArray(body)) {
        return body.slice().sort((a, b) => JSON.stringify(a._id).localeCompare(JSON.stringify(b._id)));
    }
    return body;
}

function get(urlPath) {
    return new Promise((resolve, reject) => {
        const req = http.get({ host: '127.0.0.1', port: 24763, path: urlPath, timeout: 10000 }, (res) => {
            let data = '';
            res.setEncoding('utf8');
            res.on('data', c => data += c);
            res.on('end', () => resolve({ status: res.statusCode, body: data }));
        });
        req.on('timeout', () => req.destroy(new Error('timeout')));
        req.on('error', reject);
    });
}

test('API 响应快照基线', { skip: !ENABLED && '设置 LTT_API_SNAPSHOT=1 并在已启动 tracker server 时运行' }, async () => {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    for (const [name, info] of Object.entries(manifest.endpoints)) {
        if (SKIP_ENDPOINTS.has(name)) continue;
        const snapshot = JSON.parse(fs.readFileSync(path.join(apiDir, name + '.json'), 'utf8'));
        const live = await get(info.endpoint);
        assert.equal(live.status, snapshot.status, name + ' HTTP 状态码');
        let body;
        try { body = JSON.parse(live.body); } catch (e) { body = live.body; }
        body = canonicalize(name, body);
        assert.deepEqual(body, snapshot.body, name + ' 响应体');
    }
});
