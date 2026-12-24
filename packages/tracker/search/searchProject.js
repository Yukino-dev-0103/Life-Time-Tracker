var Q = require('q');
var _ = require('lodash');
var Moment = require('moment');
var Msg = require('../message');
var ObjectId = require('mongoose').Types.ObjectId;


var searchHelper = require('./searchHelper');

//models
var Project = require('../model/project');
var Task = require('../model/Task');
var Log = require('../model/log');
var Version = require('../model/version');
var extend = require('extend');

function parseBooleanOption(value, defaultValue) {
    if (value === undefined || value === null) {
        return defaultValue;
    }
    if (Array.isArray(value)) {
        value = value[value.length - 1];
    }
    if (value === true || value === 'true') {
        return true;
    }
    if (value === false || value === 'false') {
        return false;
    }
    return defaultValue;
}

exports.query = function (options) {
    options = extend({}, options);
    options.versions = parseBooleanOption(options.versions, true);
    options.aggregate = parseBooleanOption(options.aggregate, true);
    //console.log(options);
    if (options.id) {
        //console.log('query project by id');
        return queryProjectById(options);
    } else {
        return queryProjects(options);
    }
};

function queryProjects(options) {
    return Q((async function () {
        var projects = await queryProjectsByCondition(options);
        return projects.map(function (project) {
            var obj = project.toJSON();
            obj.id = project.id;
            if (project.lastTasks) {
                obj.lastTasks = project.lastTasks.map(function (task) {
                    return task.toJSON();
                });
            }
            if (project.versions) {
                obj.versions = project.versions.map(function (version) {
                    return version.toJSON();
                });
            }
            obj.taskCount = project.taskCount;
            obj.totalTime = project.totalTime;
            return obj;
        });
    })()).catch(function (err) {
        console.error(err.stack);
        throw err;
    });
}

function queryProjectById(options) {
    if (!options.id) {
        return Q([]);
    }
    return Q((async function () {
        var project = await Project.findOne({_id: options.id}).exec();
        if (_.isEmpty(project)) {
            return null;
        }
        await appendVersionsToProject(project);
        project = await aggregateProject(project, options);
        var obj = project.toJSON();
        if (project.lastTasks) {
            obj.lastTasks = project.lastTasks.map(function (task) {
                return task.toJSON();
            });
        }
        if (project.versions) {
            obj.versions = project.versions.map(function (version) {
                return version.toJSON();
            });
        }
        obj.taskCount = project.taskCount;
        obj.totalTime = project.totalTime;
        return obj;
    })());
}

async function queryProjectsByCondition(options) {
    var conditions = getQueryConditions(options);
    var queryOptions = getQueryOptions(options);
    var args = [conditions, options.fields || null, queryOptions];
    var projects = await Project.find.apply(Project, args).exec();
    if (projects.length === 0) {
        return projects;
    }
    if (options.versions) {
        await Q.allSettled(projects.map(function (project) {
            return appendVersionsToProject(project);
        }));
        if (options.aggregate) {
            //append more info to each project
            await Q.allSettled(projects.map(function (project) {
                return aggregateProject(project, options);
            }));
        }
    }
    return projects;
}

async function appendVersionsToProject(project) {
    var versions = await Version.find({projectId: new ObjectId(project._id)})
        .sort({createdTime: -1, lastActiveTime: -1}).exec();
    project.versions = versions;
    return project;
}

async function aggregateProject(project) {
    var projectId = project.id;
    var result = await Log.aggregate([
        { $match: { project: new ObjectId(projectId) } },
        { $group: { _id: '$project', totalTime: { $sum: '$len' } } }
    ]).exec();
    var sumData = result[0];
    project.totalTime = sumData ? sumData.totalTime : 0;
    try {
        var count = await Task.countDocuments({ projectId: projectId }).exec();
        project.taskCount = count;
    } catch (err) {
        Msg.error('failed to search task count', err);
        return err;
    }
    try {
        var lastTasks = await Task.find({ projectId: projectId })
            .sort({ lastActiveTime: -1 })
            .limit(2)
            .exec();
        project.lastTasks = lastTasks;
        return project;
    } catch (err) {
        Msg.error('failed when aggreate project', err);
        throw err;
    }
}

function getQueryConditions(options) {
    var conditions = [];
    if (options.start && options.end) {
        conditions.push({
            createdTime: {
                $gt: new Moment(options.start).startOf('day').toDate(),
                $lt: new Moment(options.end).endOf('day').toDate()
            }
        });

        conditions.push({
            lastActiveTime: {
                $gt: new Moment(options.start).startOf('day').toDate(),
                $lt: new Moment(options.end).endOf('day').toDate()
            }
        });

        conditions.push({
            $and: [{
                lastActiveTime: { $gte: new Moment(options.end).endOf('day').toDate() }
            }, {
                createdTime: {$lte: new Moment(options.start).startOf('day').toDate() }
            }]
        });
    }

    if (options.name) {
        conditions.push({
            name: options.name
        });
    }

    if (!_.isEmpty(conditions)) {
        return {
            $or: conditions
        };
    }
    return null;
}

function getQueryOptions(userOptions) {
    var queryOptions = _.pick(userOptions, ['limit', 'skip']);
    //默认按照最后活动时间倒序排列
    queryOptions.sort = _.extend({lastActiveTime: -1}, searchHelper.getSortParams(userOptions.sort));
    return queryOptions;
}