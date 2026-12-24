var Q = require('q');
var _ = require('lodash');
var extend = require('extend');
//models
var Tag = require('../model/tag');

exports.query = function (options) {
    options = extend({}, options);
    if (options.id) {
        return queryTagById(options);
    } else {
        return queryTagByConditions(options);
    }
};

function queryTagById() {

}

function queryTagByConditions(options) {
    return Q((async function () {
        var conditions = {};
        if (options.name) {
            conditions.name = new RegExp(options.name);
        }
        var queryOptions = getQueryOptions(options);
        var tags = await Tag.find(conditions, null, queryOptions).exec();
        if (_.isEmpty(tags)) {
            return [];
        }
        return tags;
    })());
}

function getQueryOptions(userOptions) {
    return _.pick(userOptions, ['limit', 'skip']);
}
