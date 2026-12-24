var Q = require('q');
var _ = require('lodash');
var Moment = require('moment');
var ObjectId = require('mongoose').Types.ObjectId;
var extend = require('extend');
var Msg = require('../message');
//models
var Version = require('../model/version');
var Log = require('../model/log');
var Task = require('../model/Task');

exports.query = function (options) {
    options = extend({}, options);
    if (options.id) {
        return queryVersionById(options.id);
    } else {
        return queryVersionsByConditions(options);
    }
};

function queryVersionsByConditions(options) {
    return Q((async function () {
        var conditions = getQueryConditions(options);
        var queryOptions = getQueryOptions(options);
        var versions = await Version.find(conditions, null, queryOptions).exec();
        if (_.isEmpty(versions)) {
            return [];
        }
        return versions;
    })());
}

function queryVersionById(id) {
    if (!id) {
        return Q(null);
    }
    return Q((async function () {
        var version = await Version.findOne({_id: id}).exec();
        if (_.isEmpty(version)) {
            return null;
        }
        var result = await aggregateVersion(version);
        return extend(version.toJSON(), result);
    })());
}

function getQueryConditions(options) {
    var conditions = [],
        timeCondition = [];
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
    if (options.projectId) {
        conditions.push({
            projectId: new ObjectId(options.projectId)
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
    queryOptions.sort = {createTime: -1};
    return queryOptions;
}

async function aggregateVersion(version) {
    var versionId = version.id;
    var aggregateResult = {};
    var query = Log.aggregate([
        { $match: { version: new ObjectId(versionId) } },
        { $group: { _id: '$version', totalTime: { $sum: '$len' } } }
    ]);
    var result = await query.exec();
    var sumData = result[0];
    aggregateResult.totalTime = sumData ? sumData.totalTime : 0;
    try {
        var count = await Task.countDocuments({ versionId: versionId }).exec();
        aggregateResult.taskCount = count;
    } catch (err) {
        Msg.error('failed to calculate task count', err);
        return err;
    }
    return aggregateResult;
}
