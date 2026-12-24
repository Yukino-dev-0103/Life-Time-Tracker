/**
 * NW.js node-main entry (packaged app): starts the upgraded tracker backend
 * (Express 5 + Mongoose 8) from packages/tracker and exposes start/stop controls.
 */
'use strict';

var backend = require('../node_modules/tracker/start.js');

exports.server = backend;

// Auto-start when the app launches.
backend.start().catch(function (err) {
    console.error('[backend] failed to start:', err && (err.message || err));
});
