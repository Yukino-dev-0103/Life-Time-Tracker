'use strict';

var fs = require('fs'),
    os = require('os'),
    path = require('path'),
    moment = require('moment');
var Msg = require('./message');
var Q = require('q');
var mkdirp = require('mkdirp');
var ext = 'md';
var config = require('./conf/config');


function resolveLogDir() {
    var logDir = config.get('logDir') || '';
    if (logDir === '~' || logDir.indexOf('~/') === 0 || logDir.indexOf('~\\') === 0) {
        logDir = path.join(os.homedir(), logDir.slice(1));
    }
    if (path.isAbsolute(logDir)) {
        return path.normalize(logDir);
    }
    return path.resolve(process.cwd(), logDir);
}

function pad2(num) {
    return (num < 10 ? '0' : '') + num;
}

function getLogFilePath(dateStr) {
    var dateArr = parseDate(dateStr);
    return path.join(
        resolveLogDir(),
        String(dateArr[0]),
        pad2(dateArr[1]),
        pad2(dateArr[2]) + '.' + ext
    );
}

function readLogFiles(date) {
    var start = new Date().getTime();
    date = new moment(date).format('YYYY-MM-DD');
    var deferred = Q.defer(),
        filePath = getLogFilePath(date);
    fs.readFile(filePath, 'utf8', function (err, data) {
        if (err) {
            if (err.code === 'ENOENT') {
                deferred.resolve({
                    date: date,
                    fileContent: ''
                });
                return;
            } else {
                return deferred.reject({
                    err: err,
                    message: date + '\'s log file is not exist',
                    date: date
                });
            }
        }
        if (!data) {
            Msg.warn(date + '\'s log file ' + filePath +' is exist, but the content is empty');
        }
        //console.log('read log file cost:' + (new Date().getTime() - start));
        deferred.resolve({
            fileContent: data,
            date: date
        });
    });

    return deferred.promise;
}

function parseDate(date) {
    return date.split('-').map(function (val) {
        return parseInt(val, 10);
    });
}

function writeLogFile(date, content) {
    var deferred = Q.defer();
    date = new moment(date).format('YYYY-MM-DD');
    var file = getLogFilePath(date);
    var dir = path.dirname(file);
    //mkdir is the directory is not exist;
    mkdirp(dir, function(err) {
        if (err) {
            deferred.reject(err);
            return;
        }
        fs.writeFile(file, content, function(err) {
            if (err) {
                Msg.error('写文件' + file + '错误', err);
                return deferred.reject(err);
            }
            deferred.resolve(0);
        });
    });
    return deferred.promise;
}

function getLogSavePath() {
    return resolveLogDir() + path.sep;
}

function readFile(filePath, encode) {
    var deferred = Q.defer();
    filePath = path.resolve(__dirname, filePath);
    fs.readFile(filePath, encode || 'utf8', function (err, data) {
        if (err) {
            return deferred.reject(err, filePath);
        }
        deferred.resolve(data);
    });
    return deferred.promise;
}

function readFileSync(filePath, encode) {
    filePath = path.resolve(__dirname, filePath);
    return fs.readFileSync(filePath, encode || 'utf8');
}

function readLogFilesSync(date) {
    date = new moment(date).format('YYYY-MM-DD');
    var filePath = getLogFilePath(date);
    var fileData = fs.readFileSync(filePath, 'utf8');
    return {
        data: fileData,
        date: date
    };
}


module.exports = {
    readFile: readFile,
    readFileSync: readFileSync,
    readLogFiles: readLogFiles,
    readLogFilesSync: readLogFilesSync,
    writeLogFile: writeLogFile,
    readLogFileByDate: readLogFiles
};