'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const config = require('../packages/tracker/conf/config');
const logFileHelper = require('../packages/tracker/logFileHelper');
const scanner = require('../packages/tracker/scanner');
const overview = require('../packages/tracker/statists/perspectives/day.overview');

const fixtureDir = path.join(__dirname, 'fixtures');
const sampleLog = fs.readFileSync(path.join(fixtureDir, 'logs', '2015-08-01.md'), 'utf8');
const expectedOverview = JSON.parse(
    fs.readFileSync(path.join(fixtureDir, 'expected', 'day-overview.2015-08-01.json'), 'utf8')
);

function withTempLogDir(fn) {
    return async () => {
        const settings = config.get();
        const original = settings.logDir;
        const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ltt-log-test-'));
        settings.logDir = tmpDir;
        try {
            await fn(tmpDir);
        } finally {
            settings.logDir = original;
            fs.rmSync(tmpDir, { recursive: true, force: true });
        }
    };
}

test('logFileHelper: 读取不存在的日志文件返回空内容', withTempLogDir(async () => {
    const result = await logFileHelper.readLogFiles('2015-08-01');
    assert.equal(result.date, '2015-08-01');
    assert.equal(result.fileContent, '');
}));

test('logFileHelper: writeLogFile 创建目录并写入，readLogFiles 可读回', withTempLogDir(async (tmpDir) => {
    await logFileHelper.writeLogFile('2015-08-01', sampleLog);
    const filePath = path.join(tmpDir, '2015', '08', '01.md');
    assert.equal(fs.existsSync(filePath), true);
    assert.equal(fs.readFileSync(filePath, 'utf8'), sampleLog);

    const result = await logFileHelper.readLogFiles('2015-08-01');
    assert.equal(result.date, '2015-08-01');
    assert.equal(result.fileContent, sampleLog);
}));

test('logFileHelper: 非补零日期写入后按补零日期读取一致', withTempLogDir(async (tmpDir) => {
    await logFileHelper.writeLogFile('2015-8-1', 'single test');
    assert.equal(fs.existsSync(path.join(tmpDir, '2015', '08', '01.md')), true);
    const result = await logFileHelper.readLogFiles('2015-08-01');
    assert.equal(result.fileContent, 'single test');
}));

test('scanner: 通过日志文件扫描并解析出当天日志', withTempLogDir(async (tmpDir) => {
    await logFileHelper.writeLogFile('2015-08-01', sampleLog);
    const scanResult = await scanner.scan({ files: ['2015-08-01'] });
    assert.equal(scanResult.days.length, 1);
    const day = scanResult.days[0];
    assert.equal(day.date, '2015-08-01');
    assert.equal(day.logs.length, 12);
    assert.equal(day.logs[0].origin, '7:30 `wake`');
    assert.ok(day.logs.some(l => l.task && l.task.name === '编写API文档'));
    assert.ok(fs.existsSync(path.join(tmpDir, '2015', '08', '01.md')));
}));

test('day.overview 统计: 结果与基线快照一致', () => {
    const logs = JSON.parse(JSON.stringify(require('../packages/tracker/helper').getLogs(sampleLog, '2015-08-01')));
    const scanResult = {
        date: '2015-08-01',
        logs,
        options: { dateStr: '2015-08-01' }
    };
    const result = overview.focus({ dateStr: '2015-08-01' }, scanResult);
    const actual = {};
    for (const key of Object.keys(expectedOverview)) {
        actual[key] = JSON.parse(JSON.stringify(result[key]));
    }
    assert.deepEqual(actual, expectedOverview);
});
