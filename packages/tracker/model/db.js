/**
 * database connection (Mongoose 8, promise based)
 */
'use strict';

var mongoose = require('mongoose');
var Msg = require('../message');
var conn = null;

var DEFAULT_URI = process.env.LTT_DB_URI || 'mongodb://127.0.0.1/lifeTimeTracker';

module.exports = {
    connect: function (uri) {
        return mongoose.connect(uri || DEFAULT_URI).then(function () {
            conn = mongoose.connection;
            Msg.info('Database connect success.');
            return conn;
        }).catch(function (err) {
            Msg.error('Database connect error.', err && err.message);
            throw err;
        });
    },

    reset: function () {
        var collections = mongoose.connection.collections || {};
        return Object.keys(collections).reduce(function (promise, name) {
            return promise.then(function () {
                return collections[name].drop().then(function () {
                    Msg.success(name + ' collection dropped');
                }).catch(function (err) {
                    if (err && (err.code === 26 || err.errmsg === 'ns not found')) {
                        Msg.info('collection ' + name + ' is not exists');
                    } else {
                        Msg.error('reset collection ' + name + ' failed', err);
                    }
                });
            });
        }, Promise.resolve());
    },

    disconnect: function () {
        return mongoose.disconnect();
    },

    conn: function () {
        return conn;
    }
};
