
const mongoose = require('mongoose');

const focusSessionSchema = new mongoose.Schema({

    title: {
        type: String,
        required: true,
        trim: true
    },

    task: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Task',
        default: null
    },

    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    startedAt: {
        type: Date,
        default: Date.now
    },

    lastResumedAt: {
        type: Date,
        default: Date.now
    },

    endedAt: {
        type: Date,
        default: null
    },

    durationSeconds: {
        type: Number,
        default: 0
    },

    status: {
        type: String,
        enum: ['Running', 'Paused', 'Completed'],
        default: 'Running'
    }

}, {
    timestamps: true
});

module.exports = mongoose.model('FocusSession', focusSessionSchema);
