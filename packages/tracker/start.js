/**
 * Entry for the upgraded tracker backend (Express 5 + Mongoose 8).
 * Usage: node start.js  (or npm start)
 */
'use strict';

var path = require('path');
var mongoose = require('mongoose');
var server = require('./server/main');
var config = require('./conf/config');

var DB_URI = process.env.LTT_DB_URI || 'mongodb://127.0.0.1/lifeTimeTracker';
var PORT = process.env.LTT_SERVER_PORT ? parseInt(process.env.LTT_SERVER_PORT, 10) : config.get('serverPort');
var startPromise = null;

function start(options) {
    if (server.isRunning()) return Promise.resolve();
    if (startPromise) return startPromise;
    startPromise = mongoose.connect(DB_URI)
        .then(function () {
            return server.start(Object.assign({ port: PORT }, options || {}));
        })
        .then(function () {
            console.log('[tracker] server started on port ' + PORT + ' (db: ' + DB_URI + ')');
        })
        .catch(function (err) {
            startPromise = null;
            console.error('[tracker] failed to start:', err && (err.message || err));
            throw err;
        });
    return startPromise;
}

function stop() {
    return server.stop().then(function () {
        return mongoose.disconnect();
    }).then(function () {
        startPromise = null;
    });
}

var backend = {
    start: start,
    stop: stop,
    isRunning: function () { return server.isRunning(); }
};

global.__LTT_BACKEND__ = backend;
module.exports = backend;
module.exports.server = backend;

if (require.main === module) {
    start().catch(function () { process.exit(1); });
}
