'use strict';var Q = require('q');
var _ = require('lodash');
var Moment = require('moment');
var ObjectId = require('mongoose').Types.ObjectId;
var SearchHelper = require('./searchHelper');
//models
var Task = require('../model/Task');
var Log = require('../model/log');
var Version = require('../model/version');
var Project = require('../model/project');



exports.query = function (options) {
    options = _.extend({ populate: true }, options);
    if (options.id) {
        return queryTaskById(options);
    } else {
        SearchHelper.preprocessQuery(options, ['projects', 'tags', 'peoples', 'classes', 'versions', 'tasks']);
        return SearchHelper.getIds(options, 'Id').then(function (idConditions) {
            return queryTasksByConditions(options, idConditions);
        });
    }
};

exports.count = function (options) {
    SearchHelper.preprocessQuery(options, ['projects', 'tags', 'peoples', 'classes', 'versions', 'tasks']);
    return SearchHelper.getIds(options, 'Id').then(function (idConditions) {
        return countTasksByConditions(options, idConditions);
    });
};


async function countTasksByConditions(options, idConditions) {
    var conditions = getQueryConditions(options, idConditions);
    var counts = await Task.countDocuments(conditions || {}).exec();
    return { count: counts };
}

function queryTasksByConditions(options, idConditions) {
    return Q((async function () {
        var conditions = getQueryConditions(options, idConditions);
        var queryOptions = getQueryOptions(options);

        async function calculateTaskTimeConsume(task) {
            var taskId;
            if (_.isString(task)) {
                taskId = new ObjectId(task);
            } else {
                taskId = new ObjectId(task._id || task);
            }
            var result = await Log.aggregate([
                { $match: { task: taskId } },
                { $group: { _id: '$task', totalTime: { $sum: '$len' } } }
            ]).exec();
            var calculteResult = result[0];
            var totalTime = 0;
            if (!calculteResult) {
                totalTime = 0;
            } else {
                totalTime = calculteResult.totalTime;
            }
            //if have children, then calculate the children's time consume
            if (task.childrenIds && task.childrenIds.length > 0) {
                var results = await Q.allSettled(task.childrenIds.map(calculateTaskTimeConsume));
                totalTime = results.reduce(function (total, item) {
                    if (item.state === 'fulfilled' && item.value) {
                        var data = item.value;
                        task.children.some(function (childTask) {
                            if (childTask._id.toString() === data._id.toString()) {
                                childTask.totalTime = data.totalTime;
                            }
                        });
                        total += data.totalTime;
                    }
                    return total;
                }, totalTime);
                task.totalTime = totalTime;
                return { totalTime: totalTime, _id: taskId };
            }
            task.totalTime = totalTime;
            return { totalTime: totalTime, _id: taskId };
        }

        var hierarchy;
        if (options.hierarchy) {
            hierarchy = parseInt(options.hierarchy, 10);
        }
        if (options.parent || hierarchy === 1) {
            var parentTasks = await Task.find(conditions, options.fields || null, queryOptions).exec();
            //calculate total time consume for each task
            if (options.calculateTimeConsume) {
                await Q.allSettled(parentTasks.map(calculateTaskTimeConsume));
            }
            return parentTasks;
        }

        var lists = await Task.aggregate([{
            $match: conditions || {}
        }, {
            $sort: { lastActiveTime: -1 }
        }]).group({
            _id: '$parent',
            items: { $push: '$$ROOT' }
        }).exec();

        var tasks = [];
        var parentIndex, parentList;
        lists.some(function (list, index) {
            if (list._id === null) {
                parentIndex = index;
                return true;
            }
            return false;
        });
        if (parentIndex !== undefined) {
            parentList = lists.splice(parentIndex, 1)[0];
        }
        if (parentList) {
            parentList.items.forEach(function (parentItem) {
                var parentId = parentItem._id.toString();
                var matchIndex;
                lists.some(function (list, index) {
                    var listId = list._id;
                    if (listId !== null) {
                        listId = listId.toString();
                    }
                    if (listId === parentId) {
                        matchIndex = index;
                        return true;
                    }
                    return false;
                });
                if (matchIndex !== undefined) {
                    parentItem.childrenIds = parentItem.children;
                    parentItem.children = lists.splice(matchIndex, 1)[0].items;
                } else {
                    parentItem.childrenIds = parentItem.children;
                    parentItem.children = [];
                }
            });
            tasks = parentList.items;
        }
        tasks = lists.reduce(function (result, list) {
            return result.concat(list.items);
        }, tasks).filter(function (task) {
            if (options.status === 'done' && task.progress > 0 && task.progress < 100 && _.isEmpty(task.children)) {
                return false;
            } else {
                return true;
            }
        });
        //calculate total time consume for each task
        if (options.calculateTimeConsume) {
            await Q.allSettled(tasks.map(calculateTaskTimeConsume));
        }
        if (options.populateFields) {
            tasks = await populateFields(options.populateFields.split(','));
        }
        return tasks;

        async function populate(Model, field, result) {
            if (!Model) {
                return result;
            }
            return Model.populate(result, { path: field });
        }

        async function populateFields(fields) {
            var result = tasks;
            for (var i = 0; i < fields.length; i++) {
                var item = fields[i];
                if (item === 'project') {
                    result = await populate(Project, 'projectId', result);
                } else if (item === 'version') {
                    result = await populate(Version, 'versionId', result);
                }
            }
            return result;
        }
    })());
}

function queryTaskById(id) {

}


function getQueryConditions(options, idConditions) {
    var parentCondition;
    var tags = options.tags;
    if (options.parent === null || options.parent === 'null') {
        parentCondition =  {parent: { $type: 10 }};
    } else if (options.parent) {
        parentCondition = {parent: options.parent};
    }
    var conditions = [],
        timeCondition = [];
    if (!_.isEmpty(idConditions)) {
        conditions = conditions.concat(idConditions);
    }
    if (parentCondition) {
        conditions.push(parentCondition);
    }
    if (options.start && options.end) {
        timeCondition.push({
            createTime: {
                $gt: new Moment(options.start).startOf('day').toDate(),
                $lt: new Moment(options.end).endOf('day').toDate()
            }
        });

        timeCondition.push({
            lastActiveTime: {
                $gt: new Moment(options.start).startOf('day').toDate(),
                $lt: new Moment(options.end).endOf('day').toDate()
            }
        });

        timeCondition.push({
            $and: [{
                lastActiveTime: { $gte: new Moment(options.end).endOf('day').toDate() }
            }, {
                createTime: {$lte: new Moment(options.start).startOf('day').toDate() }
            }]
        });
    }
    var taskStatus = options.status;
    if (taskStatus === 'doing') {
        conditions.push({
            $or: [
                {progress: {$gte: 0, $lt: 100}}, //doing
                {progress: -1, children : {$not: {$size: 0}}} //have no progress but have children
            ]
        });
    } else if (taskStatus === 'done'){
        conditions.push({
            $or: [{
                progress: 100
            }, {
                progress: {$lt: 100},
                children : {$not: {$size: 0}}
            }]
        });
    }
    // if (options.projectId) {
    //     conditions.push({
    //         projectId: new ObjectId(options.projectId)
    //     });
    // }

    // if (options.versionId) {
    //     conditions.push({
    //         versionId: new ObjectId(options.versionId)
    //     });
    // }

    var isMarked = (options.marked === 'true' || options.marked === true);

    if (isMarked) {
        conditions.push({
            marked: isMarked
        });
    }

    if (options.name) {
        conditions.push({
            name: options.name
        });
    }

    if (!_.isEmpty(timeCondition)) {
        conditions.push({
            $or: timeCondition
        });
    }


    if (options.dueDays) {
        var dueDays = parseInt(options.dueDays, 10);
        //var now = new Moment();
        //console.log(dueDays, new Moment().add(dueDays, 'days').format('YYYY-MM-DD'));
        conditions.push({
            dueTime: {
                "$gt": new Moment().toDate(),
                "$lte": new Moment().add(dueDays, 'days').toDate()
            }
        });
    }
    if (options.overDue === 'true') {
        conditions.push({
            dueTime: {
                "$lt": new Moment().toDate()
            }
        });
    }

    if (options.notActiveDay) {
        var notActiveDay = parseInt(options.notActiveDay, 10);
        conditions.push({
            lastActiveTime: {
                "$lte": new Moment().subtract(notActiveDay, 'day').toDate()
            }
        });
    }

    if (!_.isEmpty(tags)) {
        conditions.push({
            tags: {
                $in: tags
            }
        });
    }

    if (!_.isEmpty(conditions)) {
        return {
            $and: conditions
        };
    }

    return null;
}

function getQueryOptions(userOptions) {
    var queryOptions = _.pick(userOptions, ['limit', 'skip']);
    //默认按照最后活动时间倒序排列
    queryOptions.sort = {lastActiveTime: -1};
    return queryOptions;
}
