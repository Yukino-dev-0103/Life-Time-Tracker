'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const helper = require('../packages/tracker/helper');

const fixtureDir = path.join(__dirname, 'fixtures');
const sampleLog = fs.readFileSync(path.join(fixtureDir, 'logs', '2015-08-01.md'), 'utf8');
const expectedLogs = JSON.parse(
    fs.readFileSync(path.join(fixtureDir, 'expected', 'helper.getLogs.2015-08-01.json'), 'utf8')
);

test('helper.getLogs: 完整样例日志解析结果与基线快照一致', () => {
    const logs = JSON.parse(JSON.stringify(helper.getLogs(sampleLog, '2015-08-01')));
    assert.equal(logs.length, 12);
    assert.deepEqual(logs, expectedLogs);
});

test('helper.getLogs: 解析分类、标签、项目、版本、任务、子任务与人员', () => {
    const logs = helper.getLogs(sampleLog, '2015-08-01');
    const taskLog = logs.find(l => l.origin.includes('编写API文档'));
    assert.deepEqual(taskLog.classes, ['WK']);
    assert.deepEqual(taskLog.tags, ['文档']);
    assert.equal(taskLog.projects[0].name, 'SuperAI');
    assert.equal(taskLog.task.name, '编写API文档');
    assert.equal(taskLog.task.progress, 30);
    assert.equal(taskLog.task.attributes.link, 'http://example.com/doc');

    const subTaskLog = logs.find(l => l.origin.includes('排查无法上传文档'));
    assert.equal(subTaskLog.version.name, '0.1.0');
    assert.equal(subTaskLog.subTask.name, '子任务A');
    assert.deepEqual(subTaskLog.signs, ['off']);

    const peopleLog = logs.find(l => l.origin.includes('散步'));
    assert.deepEqual(peopleLog.peoples, ['Alice']);
});

test('helper.getLogs: 跨天日志与单点时间日志', () => {
    const logs = helper.getLogs(sampleLog, '2015-08-01');
    const crossDay = logs.find(l => l.origin.includes('听音乐'));
    assert.equal(crossDay.start, '2015-08-01 23:35');
    assert.equal(crossDay.end, '2015-08-02 00:28');
    assert.equal(crossDay.len, 53);

    const wake = logs[0];
    assert.equal(wake.start, '2015-08-01 07:30');
    assert.equal(wake.len, 0);
    assert.ok(wake.signs.includes('wake'));

    const sleep = logs[logs.length - 1];
    assert.equal(sleep.start, '2015-08-02 01:30');
    assert.ok(sleep.signs.includes('sleep'));
});

test('helper.getLogs: 预估时长时间解析 !(30)', () => {
    const logs = helper.getLogs(sampleLog, '2015-08-01');
    const lunch = logs.find(l => l.origin.includes('午休'));
    assert.equal(lunch.estimatedTime, 30);
});

test('helper.getLogs: 无时间行默认过滤，includeNoTimeLog=true 时保留', () => {
    const withoutNoTime = helper.getLogs(sampleLog, '2015-08-01', false);
    const withNoTime = helper.getLogs(sampleLog, '2015-08-01', true);
    assert.equal(withoutNoTime.length, 12);
    assert.equal(withNoTime.length, 13);
    assert.equal(withNoTime[withNoTime.length - 1].origin, '这是一行没有时间的普通笔记');
});

test('helper.isValidLog: 区分有效/无效日志行', () => {
    assert.equal(helper.isValidLog('8:45~9:06 {NT}[修身]'), true);
    assert.equal(helper.isValidLog('这是一行没有时间的普通笔记'), false);
    assert.equal(helper.isValidLog(''), false);
});

test('helper.isWakeLog / isSleepLog: 识别首尾单点时间日志', () => {
    const logs = helper.getLogs(sampleLog, '2015-08-01');
    assert.equal(helper.isWakeLog(logs[0], 0), true);
    assert.equal(helper.isSleepLog(logs[logs.length - 1], logs.length - 1, logs.length - 1), true);
    assert.equal(helper.isWakeLog(logs[1], 1), false);
    assert.equal(helper.isSleepLog(logs[1], 1, logs.length - 1), false);
});
