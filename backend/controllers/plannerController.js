const Planner = require('../models/planner');
const Task = require('../models/task');

const isValidTime = (time) => {
    return /^([01]\d|2[0-3]):([0-5]\d)$/.test(time);
};

const validateSchedule = (date, startTime, endTime) => {
    if (!date || !startTime || !endTime) {
        return 'Date, start time and end time are required';
    }

    const selectedDate = new Date(date);

    if (Number.isNaN(selectedDate.getTime())) {
        return 'Invalid date';
    }

    if (!isValidTime(startTime) || !isValidTime(endTime)) {
        return 'Invalid time format. Use HH:mm';
    }

    if (startTime >= endTime) {
        return 'End time must be later than start time';
    }

    return null;
};

// Check whether a schedule overlaps another schedule
const hasConflict = async (
    userId,
    date,
    startTime,
    endTime,
    excludeId = null
) => {
    const selectedDate = new Date(date);
    const dayStart = new Date(Date.UTC(
        selectedDate.getUTCFullYear(),
        selectedDate.getUTCMonth(),
        selectedDate.getUTCDate()
    ));

    const nextDay = new Date(dayStart);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);

    const query = {
        user: userId,
        date: {
            $gte: dayStart,
            $lt: nextDay
        },
        startTime: {
            $lt: endTime
        },
        endTime: {
            $gt: startTime
        }
    };

    if (excludeId) {
        query._id = { $ne: excludeId };
    }

    return await Planner.findOne(query);
};

// Create schedule
const createSchedule = async (req, res) => {
    try {
        const {
            title,
            description,
            date,
            startTime,
            endTime,
            task
        } = req.body;

        if (!title || !title.trim()) {
            return res.status(400).json({
                message: 'Activity title is required'
            });
        }

        const validationError = validateSchedule(
            date,
            startTime,
            endTime
        );

        if (validationError) {
            return res.status(400).json({
                message: validationError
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

        const conflict = await hasConflict(
            req.user.userId,
            date,
            startTime,
            endTime
        );

        if (conflict) {
            return res.status(409).json({
                message: `Schedule overlaps with "${conflict.title}"`
                
               
            });
        }

        const selectedDate = new Date(date);

        const schedule = await Planner.create({
            title: title.trim(),
            description,
            date: new Date(Date.UTC(
                selectedDate.getUTCFullYear(),
                selectedDate.getUTCMonth(),
                selectedDate.getUTCDate()
            )),
            startTime,
            endTime,
            task: task || null,
            user: req.user.userId
        });

        res.status(201).json({
            message: 'Schedule created successfully',
            schedule
        });

    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
};

// Get schedules for a selected date
const getSchedules = async (req, res) => {
    try {
        const { date } = req.query;

        if (!date || Number.isNaN(new Date(date).getTime())) {
            return res.status(400).json({
                message: 'A valid date is required'
            });
        }

        const selectedDate = new Date(date);

        const dayStart = new Date(Date.UTC(
            selectedDate.getUTCFullYear(),
            selectedDate.getUTCMonth(),
            selectedDate.getUTCDate()
        ));

        const nextDay = new Date(dayStart);
        nextDay.setUTCDate(nextDay.getUTCDate() + 1);

        const schedules = await Planner.find({
            user: req.user.userId,
            date: {
                $gte: dayStart,
                $lt: nextDay
            }
        })
            .populate('task', 'title status')
            .sort({ startTime: 1 });

        res.status(200).json({
            count: schedules.length,
            schedules
        });

    } catch (error) {
        res.status(500).json({
            message: 'Unable to fetch schedules'
        });
    }
};

// Update schedule
const updateSchedule = async (req, res) => {
    try {
        const {
            title,
            description,
            date,
            startTime,
            endTime,
            task
        } = req.body;

        const schedule = await Planner.findOne({
            _id: req.params.id,
            user: req.user.userId
        });

        if (!schedule) {
            return res.status(404).json({
                message: 'Schedule not found'
            });
        }

        const updated = {
            title: title !== undefined ? title : schedule.title,
            description: description !== undefined
                ? description
                : schedule.description,
            date: date !== undefined ? date : schedule.date,
            startTime: startTime !== undefined
                ? startTime
                : schedule.startTime,
            endTime: endTime !== undefined
                ? endTime
                : schedule.endTime,
            task: task !== undefined ? task : schedule.task
        };

        if (!updated.title || !updated.title.trim()) {
            return res.status(400).json({
                message: 'Activity title is required'
            });
        }

        const validationError = validateSchedule(
            updated.date,
            updated.startTime,
            updated.endTime
        );

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        if (updated.task) {
            const existingTask = await Task.findOne({
                _id: updated.task,
                user: req.user.userId
            });

            if (!existingTask) {
                return res.status(404).json({
                    message: 'Task not found'
                });
            }
        }

        const conflict = await hasConflict(
            req.user.userId,
            updated.date,
            updated.startTime,
            updated.endTime,
            schedule._id
        );

        if (conflict) {
            return res.status(409).json({
                message: `Schedule overlaps with "${conflict.title}"`,
                conflictingSchedule: conflict
            });
        }

        const selectedDate = new Date(updated.date);

        schedule.title = updated.title.trim();
        schedule.description = updated.description;
        schedule.date = new Date(Date.UTC(
            selectedDate.getUTCFullYear(),
            selectedDate.getUTCMonth(),
            selectedDate.getUTCDate()
        ));
        schedule.startTime = updated.startTime;
        schedule.endTime = updated.endTime;
        schedule.task = updated.task || null;

        await schedule.save();

        res.status(200).json({
            message: 'Schedule updated successfully',
            schedule
        });

    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
};

// Delete schedule
const deleteSchedule = async (req, res) => {
    try {
        const schedule = await Planner.findOneAndDelete({
            _id: req.params.id,
            user: req.user.userId
        });

        if (!schedule) {
            return res.status(404).json({
                message: 'Schedule not found'
            });
        }

        res.status(200).json({
            message: 'Schedule deleted successfully'
        });

    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
};

module.exports = {
    createSchedule,
    getSchedules,
    updateSchedule,
    deleteSchedule
};
