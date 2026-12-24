var Q = require('q');
var _ = require('lodash');
var extend = require('extend');
//models
var People = require('../model/People');

exports.query = function (options) {
    options = extend({}, options);
    if (options.id) {
        return queryPeopleById(options);
    } else {
        return queryPeopleByConditions(options);
    }
};

function queryPeopleById() {

}

function queryPeopleByConditions(options) {
    return Q((async function () {
        var conditions = {};
        if (options.name) {
            conditions._id = new RegExp(options.name);
        }
        var queryOptions = getQueryOptions(options);
        var peoples = await People.find(conditions, null, queryOptions).exec();
        if (_.isEmpty(peoples)) {
            return [];
        }
        return peoples;
    })());
}

function getQueryOptions(userOptions) {
    return _.pick(userOptions, ['limit', 'skip']);
}
