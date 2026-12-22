
const FocusSession = require('../models/FocusSession');
const Task = require('../models/task');

// Start timer
const startTimer = async (req, res) => {
    try {
        const { title, task } = req.body;

        if (!title || !title.trim()) {
            return res.status(400).json({
                message: 'Session title is required'
            });
        }

        const activeSession = await FocusSession.findOne({
            user: req.user.userId,
            status: { $in: ['Running', 'Paused'] }
        });

        if (activeSession) {
            return res.status(409).json({
                message: 'An active focus session already exists'
            });
        }

        if (task) {
            const existingTask = await Task.findOne({
                _id: task,
                user: req.user.userId
            });

            if (!existingTask) {
                return res.status(404).json({
                    message: 'Task not found'
                });
            }
        }

        const session = await FocusSession.create({
            title: title.trim(),
            task: task || null,
            user: req.user.userId
        });

        res.status(201).json({
            message: 'Focus session started',
            session
        });

    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
};

// Pause timer
const pauseTimer = async (req, res) => {
    try {
        const session = await FocusSession.findOne({
            _id: req.params.id,
            user: req.user.userId,
            status: 'Running'
        });

        if (!session) {
            return res.status(404).json({
                message: 'Running session not found'
            });
        }

        const now = new Date();

        session.durationSeconds += Math.floor(
            (now - session.lastResumedAt) / 1000
        );

        session.lastResumedAt = null;
        session.status = 'Paused';

        await session.save();

        res.status(200).json({
            message: 'Timer paused',
            session
        });

    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
};

// Resume timer
const resumeTimer = async (req, res) => {
    try {
        const session = await FocusSession.findOne({
            _id: req.params.id,
            user: req.user.userId,
            status: 'Paused'
        });

        if (!session) {
            return res.status(404).json({
                message: 'Paused session not found'
            });
        }

        session.lastResumedAt = new Date();
        session.status = 'Running';

        await session.save();

        res.status(200).json({
            message: 'Timer resumed',
            session
        });

    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
};

// Stop timer
const stopTimer = async (req, res) => {
    try {
        const session = await FocusSession.findOne({
            _id: req.params.id,
            user: req.user.userId,
            status: { $in: ['Running', 'Paused'] }
        });

        if (!session) {
            return res.status(404).json({
                message: 'Active session not found'
            });
        }

        const now = new Date();

        if (session.status === 'Running') {
            session.durationSeconds += Math.floor(
                (now - session.lastResumedAt) / 1000
            );
        }

        session.endedAt = now;
        session.lastResumedAt = null;
        session.status = 'Completed';

        await session.save();

        res.status(200).json({
            message: 'Focus session completed',
            session
        });

    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
};

// Get focus sessions
const getSessions = async (req, res) => {
    try {
        const sessions = await FocusSession.find({
            user: req.user.userId
        })
            .populate('task', 'title')
            .sort({ createdAt: -1 })
            .limit(50);

        res.status(200).json({
            count: sessions.length,
            sessions
        });

    } catch (error) {
        res.status(500).json({
            message: 'Unable to fetch focus sessions'
        });
    }
};


const getFocusSummary = async (req, res) => {
    try {
        const sessions = await FocusSession.find({
            user: req.user.userId
        }).select('durationSeconds status lastResumedAt');

        const now = Date.now();
        const totalFocusSeconds = sessions.reduce((total, session) => {
            let duration = session.durationSeconds || 0;

            if (session.status === 'Running' && session.lastResumedAt) {
                duration += Math.max(
                    0,
                    Math.floor((now - new Date(session.lastResumedAt).getTime()) / 1000)
                );
            }

            return total + duration;
        }, 0);

        return res.status(200).json({
            totalFocusSeconds,
            totalSessions: sessions.length
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Unable to fetch focus summary'
        });
    }
};

module.exports = {
    startTimer,
    pauseTimer,
    resumeTimer,
    stopTimer,
    getSessions,
    getFocusSummary
};
