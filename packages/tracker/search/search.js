/**
 * search logs
 *
 */

'use strict';

var Q = require('q');
var Log = require('../model/log');
var _ = require('lodash');
var Project = require('../model/project');
var Task = require('../model/Task');
var Version = require('../model/version');
var extend = require('extend');
var Moment = require('moment');
var mongoose = require('mongoose');
var ObjectId = mongoose.Types.ObjectId;

var searchHelper = require('./searchHelper');

var NOT_EMPTY = function(val) {
    return !!val;
};

exports.query = function(options) {
    options = _.extend({
        populate: true
    }, options);
    options.count = options.count == 'true';
    searchHelper.preprocessQuery(options, ['projects', 'tags', 'peoples', 'classes', 'versions', 'tasks']);
    return Q((async function () {
        var result = await queryLog(options);
        if (_.isArray(result)) {
            result = result.map(function(item) {
                if (item.toJSON) {
                    return item.toJSON();
                }
                return item;
            });
        }
        return result;
    })());
};

function getOperator(str) {
    var operators = { '>' : '$gt', '<': '$lt', '>=': '$gte', '<=': '$lte'};
    return operators[str];
}

exports.classify = function () {
    return Q((async function () {
        async function aggregateProject() {
            var query = Log.aggregate([
                {
                    $group: {
                        _id: '$project',
                        totalTime: { $sum: '$len' }
                    }
                }
            ]);
            var projects = await query.exec();
            projects = projects.filter(function (project) {
                return project && project._id;
            });
            return Project.populate(projects, [{ path: '_id', select: 'name _id' }]);
        }

        async function aggregateVersion(projects) {
            await Q.allSettled(projects.map(async function (project) {
                if (!project || !project._id || !project._id._id) {
                    return null;
                }
                var query = Log.aggregate([
                    {
                        $match: {
                            project: new ObjectId(project._id._id)
                        }
                    },
                    {
                        $group: {
                            _id: '$version',
                            totalTime: { $sum: '$len' }
                        }
                    }
                ]);
                var versions = await query.exec();
                versions = versions.filter(function (version) {
                    return version && version._id;
                });
                versions = await Version.populate(versions, [{ path: '_id', select: 'name _id' }]);
                project.versions = versions;
            }));
            return projects;
        }

        async function aggregateTask(projects) {
            var allVersions = projects.reduce(function (all, project) {
                return all.concat(project.versions || []);
            }, []);
            await Q.allSettled(allVersions.map(async function (version) {
                if (!version || !version._id || !version._id._id) {
                    return null;
                }
                var query = Log.aggregate([
                    {
                        $match: {
                            version: new ObjectId(version._id._id)
                        }
                    },
                    {
                        $group: {
                            _id: '$task',
                            totalTime: { $sum: '$len' }
                        }
                    }
                ]);
                var tasks = await query.exec();
                tasks = await Task.populate(tasks, [{ path: '_id', select: 'name _id parent' }]);
                var parentTasks;
                tasks = tasks.filter(function (t) {
                    return t && t._id && t._id._id;
                });
                parentTasks = tasks.filter(function (task) {
                    if (task._id && task._id._id && !task._id.parent) {
                        task.children = [];
                        return true;
                    }
                    return false;
                });
                var task, pTask, pid, tpid;
                for (var i = 0; i < tasks.length; i++) {
                    task = tasks[i];
                    if (!task._id || !task._id.parent) { continue; }
                    for (var j = 0, plen = parentTasks.length; j < plen; j++) {
                        pTask = parentTasks[j];
                        if (!pTask._id) {
                            continue;
                        }
                        tpid = task._id.parent;
                        pid = pTask._id._id;
                        if (pid && tpid && tpid.toString() === pid.toString()) {
                            if (pTask.autofill) {
                                pTask.totalTime += task.totalTime;
                            }
                            pTask.children.push(task);
                            break;
                        }
                    }
                    if (j === plen) {
                        parentTasks.push({
                            autofill: true,
                            _id: { _id: task._id.parent, name: '' },
                            totalTime: task.totalTime,
                            children: [task]
                        });
                    }
                }
                version.tasks = parentTasks;
            }));
            return projects;
        }

        var projects = await aggregateProject();
        projects = await aggregateVersion(projects);
        return aggregateTask(projects);
    })());
};

async function queryLog(options) {
    var conditions = searchHelper.getQueryConditions(options);
    if (!conditions.$and) {
        conditions.$and = [];
    }
    if (options.date) {
        conditions.$and.push({
            date: new Date(options.date)
        });
    } else {
        var dateCondition;
        if (options.start) {
            dateCondition = { $gte: Moment(options.start).startOf('day').toDate() };
        }
        if (options.end) {
            dateCondition = extend({}, dateCondition, { $lt: Moment(options.end).endOf('day').toDate() });
        }
        if (dateCondition) {
            conditions.$and.push({ date: dateCondition });
        }
    }
    if (options.startTime) {
        conditions.$and.push({
            start: { $gte: Moment(options.startTime).toDate() }
        });
    }

    if (options.endTime) {
        conditions.$and.push({
            end: { $lte: Moment(options.endTime).toDate() }
        });
    }

    if (options.len) {
        var lenConditions = options.len.split('AND');
        var condition = {};
        lenConditions.forEach(function (lenCondition) {
            var numStr = lenCondition.match(/\d+/, ''),
                operatorStr = lenCondition.replace(/\d+/, ''),
                num;
            if (numStr) {
                num = parseInt(numStr, 10);
                if (!operatorStr) {
                    condition = num;
                } else if (operatorStr !== '=') {
                    condition[getOperator(operatorStr)] = num;
                } else {
                    condition = num;
                }
            }
        });
        conditions.$and.push({
            len: condition
        });
    }
    if (_.isEmpty(conditions.$and)) {
        conditions = {};
    }
    var hasMatchIds = function(idConditions, userFilters) {
        if (_.isEmpty(idConditions)) {
            return false;
        }
        return userFilters.reduce(function(result, filterName) {
            return result && idConditions.filter(function(condition) {
                return !_.isEmpty(condition[filterName]);
            }).length > 0;
        }, true);
    };
    var idsConditions = await searchHelper.getIds(options);
    var userFilters = ['project', 'task', 'version'].filter(function(filterName) {
        return options[filterName + 's']; //append 's' because options is plural, like projects;
    });
    //if can't find any suit ids, then no need for logs query
    //return empty array immediately
    if (!_.isEmpty(userFilters) && !hasMatchIds(idsConditions, userFilters)) {
        return [];
    }
    var queryOptions = getQueryOptions(options);
    conditions.$and = (conditions.$and || []).concat(idsConditions);
    if (_.isEmpty(conditions.$and)) {
        conditions = {};
    }
    var args = [
        conditions,
        options.fields || null,
        queryOptions
    ];
    var sortOption = _.extend({ start: 1 }, searchHelper.getSortParams(options.sort));
    var groupOption = searchHelper.getGroupParams(options.group);
    if (options.count === true) {
        var count = await Log.countDocuments(conditions).exec();
        return { count: count };
    }
    if (!groupOption && !options.sum) {
        var findQuery = Log.find.apply(Log, args);
        if (options.populate) {
            findQuery = findQuery.populate([{
                path: 'project'
            }, {
                path: 'task'
            }, {
                path: 'version'
            }]);
        }
        var logs = await findQuery.sort(sortOption).exec();
        //populate sub task
        var tasks = logs.map(function(log) {
            return log.task;
        }).filter(NOT_EMPTY);
        await Task.populate(tasks, 'parent');
        return logs;
    } else {
        var aggregate = Log.aggregate([
            {
                $match: conditions
            }
        ]).sort(sortOption);

        if (options.group && options.group.indexOf('classes') >= 0) {
            aggregate = aggregate.unwind('classes');
        }

        if (options.group && options.group.indexOf('tags') >= 0) {
            aggregate = aggregate.unwind('tags');
        }

        if (options.group && options.group.indexOf('peoples') >= 0) {
            aggregate = aggregate.unwind('peoples');
        }

        if (options.sum) {
            aggregate = aggregate.group({
                _id: groupOption || null,
                totalTime: { $sum: '$len' }
            }).sort({ totalTime: -1 });
        } else {
            aggregate = aggregate.group({
                _id: groupOption,
                logs: { $push: '$$ROOT' }
            });
        }
        if (options.limit) {
            aggregate = aggregate.limit(parseInt(options.limit, 10));
        }
        var result = await aggregate.exec();
        var map = {
            project: Project,
            task: Task,
            version: Version
        };

        async function populate(group) {
            var singleGroup = (group.split(' ').length === 1);
            if (singleGroup) {
                var model = map[group];
                var select = 'name';
                if (model) {
                    if (group === 'task') {
                        select += ' parent';
                    }
                    return model.populate(result, [{ path: '_id', select: select }]);
                }
                return result;
            } else {
                var current = result;
                if (group.indexOf('project') >= 0) {
                    current = await Project.populate(current, [{ path: '_id.project', select: 'name' }]);
                }
                if (group.indexOf('version') >= 0) {
                    current = await Version.populate(current, [{ path: '_id.version', select: 'name' }]);
                }
                if (group.indexOf('task') >= 0) {
                    current = await Task.populate(current, [{ path: '_id.task', select: 'name parent' }]);
                }
                return current;
            }
        }

        if (options.group) {
            var tmpArr = options.group.split(' ');
            var noPopulate = tmpArr.length === 1 && tmpArr[0].indexOf('date') === 0;
            if (options.populate && !noPopulate && map[options.group]) {
                result = await populate(options.group);
            }
        }
        return result;
    }
}

function getQueryOptions(usrOptions) {
    var queryOptions = _.pick(usrOptions, ['limit', 'skip']);
    return queryOptions;
}
