/**
 * sleep period
 * sleepTime sleep length of one day
 * sleepMoment the time to go to bed
 * wakeMoment the time woke
 */
'use strict';

var Q = require('q');
var Stat = require('../../model/Stat');
var Moment = require('moment');

var timeFormat = 'YYYY-MM-DD HH:mm:ss';

exports.generate = function (options) {
    return Q((async function () {
        var queryConditions = {};
        if (!options.start || !options.end) {
            throw { message: 'do not have start and end params' };
        }
        queryConditions.date = {
            $gte: Moment(options.start).startOf('day').toDate(),
            $lt: Moment(options.end).endOf('day').toDate()
        };
        var results = await Stat.find(queryConditions, null).sort({ date: 1 }).exec();
        return results.map(function (stat) {
            var result = stat.result;
            return {
                date: result.date,
                sleepMoment: new Moment(result.sleepMoment).format(timeFormat),
                wakeMoment: new Moment(result.wakeMoment).format(timeFormat),
                sleepTime: result.sleepTime
            };
        });
    })());
};
