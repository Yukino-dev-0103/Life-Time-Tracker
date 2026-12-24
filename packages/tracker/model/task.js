

var mongoose = require('mongoose'),
    Schema = mongoose.Schema,
    ObjectId = Schema.ObjectId;

var Task = Schema({
    name: String,
    attributes: Object,
    children: [{type: ObjectId, ref: "Task"}],
    parent: { type: ObjectId, default: null},
    tags: Array,
    projectId: ObjectId,
    versionId: ObjectId,
    progress: {type: Number, default: -1},
    createTime: Date,
    updateTime: {type: Date, default: null},
    lastActiveTime: Date,
    type: {type: String, default: null},
    estimatedTime: Number, //estimated time that task would need
    deferUntil: Date, // task start defer  until this date
    completeTime: Date, //the time when task completed
    dueTime: Date,
    //frozen: { type: Boolean, default: false},
    marked: { type: Boolean, default: false},
    totalTime: Number
});


Task.methods.complete = function () {
    this.set('progress', 100);
    return this.save();
};

Task.methods.restart = function () {
    this.set('progress', 0);
    return this.save();
};

Task.methods.freeze = function () {
    this.set('frozen', true);
    return this.save();
};

module.exports = mongoose.model('Task', Task);
