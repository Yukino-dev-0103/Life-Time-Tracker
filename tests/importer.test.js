'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const mongoose = require('../packages/tracker/node_modules/mongoose');
const Log = require('../packages/tracker/model/log');
const Project = require('../packages/tracker/model/project');
const Task = require('../packages/tracker/model/Task');
const LogClass = require('../packages/tracker/model/LogClass');
const Tag = require('../packages/tracker/model/tag');
const People = require('../packages/tracker/model/People');
const Version = require('../packages/tracker/model/version');

const TEST_DB = 'mongodb://127.0.0.1/lifeTimeTracker_test';
const sampleLog = fs.readFileSync(path.join(__dirname, 'fixtures', 'logs', '2015-08-01.md'), 'utf8');

async function connect() {
    await mongoose.connect(TEST_DB);
}

async function dropDb() {
    await mongoose.connection.db.dropDatabase();
}

async function count(model) {
    return model.countDocuments({}).exec();
}

async function findOne(model, query) {
    return model.findOne(query).exec();
}

test('importer.importLogContent: 导入样例日志到测试库并校验落库结果', async (t) => {
    try {
        await connect();
    } catch (err) {
        t.skip('MongoDB 127.0.0.1 不可用: ' + err.message);
        return;
    }
    try {
        await dropDb();
        const importer = require('../packages/tracker/importer');
        await importer.importLogContent('2015-08-01', sampleLog);

        const counts = {
            logs: await count(Log),
            projects: await count(Project),
            tasks: await count(Task),
            classes: await count(LogClass),
            tags: await count(Tag),
            peoples: await count(People),
            versions: await count(Version)
        };
        assert.equal(counts.logs, 12);
        assert.equal(counts.projects, 5);
        assert.equal(counts.tasks, 6);
        assert.equal(counts.classes, 6);
        assert.equal(counts.tags, 12);
        assert.equal(counts.peoples, 1);
        assert.ok(counts.versions >= 5);

        const taskLog = await findOne(Log, { origin: /编写API文档/ });
        assert.ok(taskLog, '应存在“编写API文档”日志');
        assert.equal(taskLog.len, 39);
        assert.deepEqual(taskLog.classes, ['WK']);
        assert.deepEqual(taskLog.tags, ['文档']);
        assert.equal(taskLog.content, '   编写接口文档的注释');
        assert.ok(taskLog.project, '日志应关联项目');
        assert.ok(taskLog.task, '日志应关联任务');

        const wakeLog = await findOne(Log, { origin: '7:30 `wake`' });
        assert.ok(wakeLog);
        assert.equal(wakeLog.len, 0);
        assert.ok(wakeLog.signs.includes('wake'));
    } finally {
        try { await dropDb(); } catch (e) { /* ignore cleanup error */ }
        await mongoose.disconnect();
    }
});
