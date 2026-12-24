'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const trackerRoot = path.join(__dirname, '..', 'packages', 'tracker');
const mongoose = require(path.join(trackerRoot, 'node_modules', 'mongoose'));
const trackerServer = require(path.join(trackerRoot, 'server', 'main'));
const Goal = require(path.join(trackerRoot, 'model', 'Goal'));
const Task = require(path.join(trackerRoot, 'model', 'Task'));
const Project = require(path.join(trackerRoot, 'model', 'project'));
const Version = require(path.join(trackerRoot, 'model', 'version'));
const LogClass = require(path.join(trackerRoot, 'model', 'LogClass'));
const Affect = require(path.join(trackerRoot, 'model', 'Affect'));

const PORT = 24765;
const BASE = `http://127.0.0.1:${PORT}`;

async function request(method, pathname, body) {
    const res = await fetch(BASE + pathname, {
        method,
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined
    });
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch { json = text; }
    return { status: res.status, body: json };
}

test('核心写接口集成测试（goals / tasks / projects / classes / affects）', async (t) => {
    try {
        await mongoose.connect('mongodb://127.0.0.1/lifeTimeTracker_crud_test');
        await mongoose.connection.db.dropDatabase();
    } catch (err) {
        t.skip('MongoDB 127.0.0.1 不可用: ' + err.message);
        return;
    }
    await trackerServer.start({ port: PORT });
    try {
        // Goals CRUD
        let r = await request('POST', '/goals', { name: 'Test Goal', estimatedTime: 60, granularity: 'day', filter: '{}' });
        assert.equal(r.status, 200);
        assert.equal(r.body.name, 'Test Goal');
        const goalId = r.body._id;
        r = await request('POST', `/goals/${goalId}`, { name: 'Test Goal Updated' });
        assert.equal(r.status, 200);
        r = await request('GET', '/goals');
        assert.equal(r.status, 200);
        assert.ok(r.body.some((g) => g.name === 'Test Goal Updated'));
        r = await request('DELETE', `/goals/${goalId}`);
        assert.equal(r.status, 200);
        assert.equal(await Goal.countDocuments({ _id: goalId }), 0);

        // Classes update / delete
        await LogClass.create({ _id: 'TMP', name: 'Tmp', color: '#111111' });
        r = await request('POST', '/classes/TMP', { name: 'Tmp2', color: '#222222' });
        assert.equal(r.status, 200);
        assert.equal((await LogClass.findById('TMP').exec()).name, 'Tmp2');
        r = await request('DELETE', '/classes/TMP');
        assert.equal(r.status, 200);
        assert.equal(await LogClass.findById('TMP'), null);

        // Tasks update / delete (and subtask removal)
        const project = await Project.create({ name: 'CRUD Project', createdTime: new Date(), lastActiveTime: new Date() });
        const version = await Version.create({ name: 'v1', projectId: project._id });
        const task = await Task.create({ name: 'Parent Task', projectId: project._id, versionId: version._id, progress: 0, children: [] });
        const child = await Task.create({ name: 'Child Task', projectId: project._id, versionId: version._id, parent: task._id, progress: 0 });
        await Task.updateOne({ _id: task._id }, { $push: { children: child._id } });
        r = await request('POST', `/tasks/${task._id}`, { progress: 100, marked: true });
        assert.equal(r.status, 200);
        const updatedTask = await Task.findById(task._id).exec();
        assert.equal(updatedTask.progress, 100);
        assert.equal(updatedTask.marked, true);
        r = await request('DELETE', `/tasks/${task._id}`);
        assert.equal(r.status, 200);
        assert.equal(r.body.subTaskCount, 1);
        assert.equal(await Task.countDocuments({ _id: { $in: [task._id, child._id] } }), 0);

        // Project delete cascades versions and tasks
        const task2 = await Task.create({ name: 'T2', projectId: project._id, versionId: version._id, progress: 0 });
        r = await request('DELETE', `/projects/${project._id}`);
        assert.equal(r.status, 200);
        assert.equal(r.body.success, true);
        assert.equal(await Project.countDocuments({ _id: project._id }), 0);
        assert.equal(await Version.countDocuments({ projectId: project._id }), 0);
        assert.equal(await Task.countDocuments({ _id: task2._id }), 0);

        // Affects / affectRecords
        r = await request('POST', '/affects', { name: 'Happy', type: 'P' });
        assert.equal(r.status, 200);
        const affectId = r.body._id;
        r = await request('GET', '/affects');
        assert.equal(r.status, 200);
        assert.ok(r.body.P.some((a) => a.name === 'Happy'));
        r = await request('POST', '/affectRecords', { [affectId]: 4 });
        assert.equal(r.status, 200);
        assert.ok(Array.isArray(r.body));
        assert.equal(r.body.length, 1);
    } finally {
        await trackerServer.stop().catch(() => {});
        try { await mongoose.connection.db.dropDatabase(); } catch (e) { /* ignore */ }
        await mongoose.disconnect().catch(() => {});
    }
});
