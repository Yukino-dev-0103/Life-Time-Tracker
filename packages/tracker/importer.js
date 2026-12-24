/**
 * import logs to database
 */

'use strict';

var scanner = require('./scanner');
var Q = require('q');
var Moment = require('moment');
var extend = require('extend');
var helper = require('./helper');

/** Models */

var Log = require('./model/log');
var Project = require('./model/project');
var ProjectObject = require('./model/fundament/Project');
var Task = require('./model/Task');
var Version = require('./model/version');
var Tag = require('./model/tag');
var Stat = require('./model/Stat');
var LogClass = require('./model/LogClass');
var People = require('./model/People');
var randomColor = require('randomcolor');


/*statists*/
var DayStat = require('./statists/day');


//var syncNoteSig = require('./globalSignals').syncNote;
var Msg = require('./message');
var _ = require('lodash');


//import note to database after sync success;
/*syncNoteSig.add(function (files) {
    importFromLogFile({
        files: files
    });
});*/

var importedLogCount = 0;

/*
process.on('message', function (msg) {
    if (msg.command === 'import_log') {
        Msg.log('%%%%%%%%%%importlog', msg);
        importLogContent(msg.date, msg.logContent).then(function (a, b) {
            Msg.log(a,b);
            process.send({success: true});
        }).catch(function (err) {
            process.send({success: false, error: err});
        });
    }
});*/

/**
 * import data from log file into database
 * @param  {Object} options
 * @return {Promise}
 */
function importFromLogFile(options) {
    var deferred = Q.defer();
    //scan the data
    scanner.scan(options)
        .then(function (scanResult) {
            var days = scanResult.days || [scanResult];
            importLogs(days).then(function () {
                deferred.resolve();
            });
        }).then(function () {
            Msg.success('logs have been imported into database successfully.');
        }).catch(function (err) {
            Msg.error('Something wrong happen when imported logs into database.');
            deferred.reject(err);
        });
    return deferred.promise;
}


var waitToImportedLogCount = 0,
    totalNumberRemoved = 0;
function importLogs(days) {
    waitToImportedLogCount = 0;
    totalNumberRemoved = 0;

    var promise = days.reduce(function (promise, day) {
        waitToImportedLogCount += day.logs.length;
        return promise.then(importDay.bind(null, day));
    }, Q(1));
    Msg.info('Import Logs Count:' + waitToImportedLogCount);
    return promise;
}

async function importDay(day) {
    Msg.log('import', day);
    if (_.isEmpty(day)) {
        return;
    }
    var logs = day.logs;
    var date = day.date;
    waitToImportedLogCount = logs.length;
    totalNumberRemoved = 0;
    var t1 = Date.now(), t2, t3, t4;

    //remove the same day's log before import
    var removeResult = await Log.deleteMany({ date: new Date(day.date) }).exec();
    var numberRemoved = removeResult && typeof removeResult.deletedCount === 'number' ? removeResult.deletedCount : 0;
    t2 = Date.now();
    Msg.log('remove log cost: ' + (t2 - t1));
    if (!numberRemoved) {
        Msg.debug('不需要清空' + date);
    } else {
        Msg.debug('已清空' + date + '的数据, affected:' + numberRemoved);
    }
    totalNumberRemoved += numberRemoved;
    if (_.isEmpty(logs)) {
        Msg.warn('[import log]' + date + '\'s have no log');
        return;
    }
    //insert sequence, make sure that task will not repeat
    for (var i = 0; i < logs.length; i++) {
        await importLog(date, logs[i]);
    }
    t3 = Date.now();
    Msg.log('import log cost:' + (t3 - t2));
    await statAndSaveToDatabase(day);
    t4 = Date.now();
    Msg.log('save and stat log cost: ' + (t4 - t3));
    Msg.success('Successfully Import Day ' + date);
}

async function statAndSaveToDatabase(day) {
    var result = DayStat.dispose({ dateStr: day.date }, day);
    var stat = await Stat.findOne({ date: new Moment(day.date).toDate() }).exec();
    var now = new Moment().toDate();
    if (!stat) {
        Msg.log('create stat result' + day.date);
        await Stat.create({
            date: new Moment(day.date).toDate(),
            result: result,
            createTime: now,
            updateTime: now
        });
    } else {
        Msg.log('update stat result' + day.date);
        stat.result = result;
        stat.updateTime = new Moment().toDate();
        await stat.save();
    }
}

async function importLog(date, log) {
    log.project = log.projects[0];
    // import tags
    var logClasses = log.classes;
    var promises;
    if (!_.isEmpty(logClasses)) {
        promises = logClasses.map(function (cls) {
            return cls ? importLogClass(cls) : Q(1);
        });
    } else {
        promises = [Q(1)];
    }
    await Q.allSettled(promises);
    await importTags(log.tags);
    await importPeoples(log.peoples, log.end || log.start);
    //import project
    if (!log.project && log.task) {
        log.project = new ProjectObject('Inbox', {});
    }
    var projectId = await importProject(log.project, _.pick(log, ['tags', 'classes', 'start', 'end']));
    //importVersion
    var version = null;
    var projectProgress = null;
    if (projectId) {
        projectProgress = log.project.progress;
    }
    version = log.version;
    if (log.project && log.project.version) {
        version = { name: log.project.version };
    }
    //if no version, then put in Inbox
    if (!version) {
        version = { name: 'Inbox' };
    }
    var versionId = await importVersion(version, {
        projectId: projectId,
        createTime: log.start,
        lastActiveTime: log.end || log.start
    });
    //import task;
    var task = await importTask(log.task, {
        projectId: projectId,
        versionId: versionId,
        tags: log.tags,
        createTime: log.start,
        lastActiveTime: log.end || log.start,
        hasSubTasks: !_.isEmpty(log.subTask)
    });
    var subTask = null;
    if (log.subTask) {
        subTask = await importTask(log.subTask, {
            projectId: projectId,
            versionId: versionId,
            tags: log.tags,
            createTime: log.start,
            lastActiveTime: log.end || log.start,
            parent: task
        });
    }
    var taskId = task && task._id ? task._id : null;
    var subTaskId = subTask && subTask._id ? subTask._id : null;
    var progress = {
        subTask: getProgress(log.subTask),
        task: getProgress(log.task),
        version: getProgress(log.version),
        project: getProgress(log.project)
    };
    Msg.log(progress);
    var logModel = new Log(_.extend({ date: date }, log, {
        project: projectId,
        task: subTaskId || taskId,
        subTask: subTaskId,
        version: versionId,
        progress: progress
    }));
    try {
        await logModel.save();
        importedLogCount++;
        if (importedLogCount === waitToImportedLogCount) {
            Msg.success('Import Logs finished, count:' + importedLogCount);
        }
    } catch (err) {
        Msg.error('Save Log failed!', err);
        throw err;
    }

    function getProgress(obj) {
        var p = null;
        if (obj && _.isNumber(obj.progress)) {
            p = obj.progress;
        }
        return p;
    }
}

async function importProject(project, attrs) {
    var tags = attrs.tags,
        classes = attrs.classes;
    if (!project) {
        return null;
    }
    var queryCondition = getProjectQueryCondition(project);
    //check the existence of project
    var result = await Project.findOne(queryCondition).exec();
    if (!result) {
        project.createdTime = new Moment(attrs.start).toDate();
        project.lastActiveTime = new Moment(attrs.end).toDate();
        project.tags = tags || [];
        project.classes = classes || [];
        var projectModel = new Project(project);
        //save to database
        try {
            var saved = await projectModel.save();
            Msg.success('Successfully save Project ' + project.name);
            return saved.id;
        } catch (err) {
            Msg.error('Project' + ' create failed!' + JSON.stringify(project), err);
            throw err;
        }
    } else {
        var diffLastActiveTime = new Moment(attrs.end || attrs.start).diff(result.lastActiveTime);
        var diffCreatedTime = new Moment(attrs.start).diff(result.createdTime);
        //update progress
        if (_.isNumber(project.progress)) {
            if (diffLastActiveTime >= 0) {
                Msg.log('update progress of ' + result.name + ' to ' + project.progress);
                result.progress = project.progress;
            } else {
                Msg.log('no need to update progress, of ' + project.name + ' diff=' + diffLastActiveTime);
            }
        }
        if (diffCreatedTime < 0) {
            result.createdTime = new Moment(attrs.start).toDate();
            Msg.log('update createdTime ' + attrs.start);
        }
        if (diffLastActiveTime >= 0) {
            result.lastActiveTime = new Moment(attrs.end).toDate();
        }
        if (!_.isEmpty(tags)) {
            result.tags.addToSet(tags);
        }
        result.attributes = extend({}, result.attributes, project.attributes);
        var resultClasses = result.classes;
        if (resultClasses && !_.isEmpty(classes)) {
            var appendClasses = [];
            classes.forEach(function (newCls) {
                if (resultClasses.indexOf(newCls) < 0) {
                    appendClasses.push(newCls);
                }
            });
            resultClasses.push.apply(resultClasses, appendClasses);
        }
        try {
            var updated = await result.save();
            Msg.debug('Project ' + updated.name + ' exists, last active time updated, affected' + 1 + 'record');
            return updated._id;
        } catch (err) {
            Msg.error('Project' + ' update failed!' + JSON.stringify(project), err);
            throw err;
        }
    }
}

function getProjectQueryCondition(project) {
    //var version = project.version;
    var queryCondition = {
        name: project.name,
    };
    /*
    if (version) {
        queryCondition.version = version;
    } else if (exceptVersion) {
        queryCondition.version = {$exists: false};
    }*/
    return queryCondition;
}




async function importTask(taskObj, info) {
    var projectId = info.projectId,
        versionId = info.versionId,
        createTime = info.createTime,
        parent = info.parent,
        tags = info.tags,
        lastActiveTime = info.lastActiveTime;

    function appendInfo(taskObj) {
        if (taskObj.progress === 100 && lastActiveTime) {
            taskObj.completeTime = new Moment(lastActiveTime).toDate();
        }
        taskObj.projectId = projectId;
        taskObj.versionId = versionId;
        taskObj.createTime = createTime;
        taskObj.lastActiveTime = lastActiveTime;
        taskObj.parent = parent ? parent.id : null;
        return taskObj;
    }

    async function addToParent(parent, child) {
        if (!parent) {
            return child;
        }
        parent.children.addToSet(child._id);
        await parent.save();
        return child;
    }

    if (!taskObj) {
        return {};
    }
    var condition = { name: taskObj.name };
    if (projectId) {
        condition.projectId = projectId;
    }
    if (versionId) {
        condition.versionId = versionId;
    }
    if (parent) {
        condition.parent = parent._id;
    } else {
        condition.parent = { $type: 10 };
    }
    var task = await Task.findOne(condition).exec();
    //if task already exist
    if (task) {
        Msg.debug('Task ' + taskObj.name + ' exist ');
        var diffLastActiveTime = new Moment(lastActiveTime).diff(task.lastActiveTime);
        if (_.isNumber(taskObj.progress)) {
            if (diffLastActiveTime >= 0) {
                Msg.log('update progress of ' + task.name + ' to ' + taskObj.progress + ' diff:' + diffLastActiveTime);
                task.progress = taskObj.progress;
            } else {
                Msg.log('no need to update progress, of ' + task.name + ' diff=' + diffLastActiveTime);
            }
            if (taskObj.progress === 100 && lastActiveTime) {
                task.completeTime = new Moment(lastActiveTime).toDate();
            }
        }
        if (diffLastActiveTime >= 0) {
            task.lastActiveTime = lastActiveTime;
        }
        var diffCreateTime = new Moment(createTime).diff(task.createTime);
        if (diffCreateTime < 0) {
            task.createTime = new Moment(createTime).toDate();
            Msg.log('update createdTime ' + createTime);
        }
        if (!_.isEmpty(tags)) {
            task.tags.addToSet(tags);
        }
        if (taskObj.type) {
            task.type = taskObj.type;
        }
        task.attributes = extend({}, task.attributes, taskObj.attributes);
        try {
            var updated = await task.save();
            Msg.debug('Task ' + task.name + ' exists, last active time updated, affected' + 1 + 'record');
            return addToParent(parent, updated);
        } catch (err) {
            Msg.error('Task' + task.name + ' update failed!', err);
            throw err;
        }
    } else {
        taskObj = appendInfo(taskObj);
        taskObj.tags = tags || [];
        var taskModel = new Task(taskObj);
        try {
            var result = await taskModel.save();
            Msg.debug(result.name + ' import success. _id:' + result.id);
            return addToParent(parent, result);
        } catch (err) {
            throw err;
        }
    }
}

async function importVersion(versionObj, options) {
    var projectId = options.projectId;
    var lastActiveTime = options.lastActiveTime;
    if (!versionObj) {
        return null;
    }
    var condition = {
        name: versionObj.name,
        projectId: projectId
    };
    var version = await Version.findOne(condition).exec();
    if (version) {
        Msg.debug('Version ' + versionObj.name + ' exist ' + version.id);
        version.attributes = extend({}, version.attributes, versionObj.attributes);
        var diffLastActiveTime = new Moment(lastActiveTime).diff(version.lastActiveTime);
        if (_.isNumber(versionObj.progress)) {
            if (diffLastActiveTime >= 0) {
                Msg.log('update progress of ' + version.name + ' to ' + versionObj.progress + ' diff:' + diffLastActiveTime);
                version.progress = versionObj.progress;
            } else {
                Msg.log('no need to update progress, of version ' + version.name);
            }
            if (versionObj.progress === 100 && lastActiveTime) {
                version.completeTime = new Moment(lastActiveTime).toDate();
            }
        }
        var diffCreateTime = new Moment(options.createTime).diff(version.createTime);
        if (diffCreateTime < 0) {
            version.createTime = new Moment(options.createTime).toDate();
            Msg.log('update createdTime ' + options.createTime);
        }
        if (diffLastActiveTime >= 0) {
            version.lastActiveTime = lastActiveTime;
        } else {
            Msg.log('no need to update lastActiveTime of version ' + version.name);
        }
        try {
            await version.save();
            Msg.debug('Version' + version.name + ' exists and updated');
            return version._id;
        } catch (err) {
            Msg.error('Version' + version.name + ' update failed!', err);
            throw err;
        }
    } else {
        versionObj = extend(versionObj, _.pick(options, ['lastActiveTime', 'createTime', 'projectId']));
        if (versionObj.progress === 100 && lastActiveTime) {
            versionObj.completeTime = new Moment(lastActiveTime).toDate();
            Msg.log('complete version ');
        }
        var versionModel = new Version(versionObj);
        try {
            var result = await versionModel.save();
            Msg.success('Successfully import version ' + versionObj.name + ' _id:' + result.id);
            return result.id;
        } catch (err) {
            Msg.error('Import Version' + versionObj.name, err);
            throw err;
        }
    }
}

function importTags (tags) {
    if (!tags) {
        return Q(1);
    }
    if (!_.isArray(tags)) {
        tags = [tags];
    }
    return tags.reduce(function (promise, tag) {
        return promise.then(importTag(tag));
    }, Q(1));
}

async function importTag(tagName) {
    var tag = await Tag.findOne({ name: tagName }).exec();
    var now = new Date();
    if (!tag) {
        try {
            await Tag.create({
                name: tagName,
                lastActiveTime: now,
                createTime: now
            });
            Msg.success('Import tag success');
            return true;
        } catch (err) {
            throw err;
        }
    } else {
        tag.lastActiveTime = now;
        await tag.save();
        return false;
    }
}

function importPeoples (peoples, lastActiveTime) {
    if (!peoples) {
        return Q(1);
    }
    if (!_.isArray(peoples)) {
        peoples = [peoples];
    }
    return peoples.reduce(function (promise, people) {
        var relations = peoples.filter(function (p) { return p !== people});
        return promise.then(importPeople(people, lastActiveTime, relations));
    }, Q(1));
}


async function importPeople(people, lastActiveTime, relations) {
    if (!_.isArray(relations) && _.isString(relations)) {
        relations = [relations];
    }
    var result = await People.findById(people).exec();
    if (!result) {
        var created = await People.create({
            _id: people,
            relations: relations,
            lastActiveTime: new Moment(lastActiveTime).toDate()
        });
        Msg.success('Import people ' + people + ' success');
        return created;
    } else {
        var diffLastActiveTime = new Moment(lastActiveTime).diff(result.lastActiveTime);
        if (diffLastActiveTime > 0) {
            result.lastActiveTime = new Moment(lastActiveTime).toDate();
        }
        if (result.relations && !_.isEmpty(relations)) {
            result.relations.addToSet(relations);
        }
        try {
            var res = await result.save();
            Msg.debug('People ' + people + ' exists, last active time updated, affected' + 1 + 'record');
            return res;
        } catch (err) {
            Msg.error('People' + people + ' update failed!', err);
            throw err;
        }
    }
}

async function importLogClass(logClass) {
    var cls = await LogClass.findById(logClass).exec();
    if (!cls) {
        try {
            return await LogClass.create({
                _id: logClass,
                name: logClass,
                color: randomColor({ luminosity: 'dark' })
            });
        } catch (err) {
            Msg.error('insert log class while create ' + logClass + ' failed');
            throw err;
        }
    }
    return cls;
}

exports.importFromLogFile = importFromLogFile;
function importLogContent (date, logContent) {
    var logs;
    try {
        logs = helper.getLogs(logContent, date);
    } catch(e) {
        console.error(e.stack);
        return Q({logs: [],date: date});
    }
    return importDay({
        logs: logs,
        date: date
    });
}
exports.importLogContent = importLogContent;