const Task = require('../models/task');

const createTask = async (req, res) => {
    try {
        const {
            title,
            description = '',
            category = 'General',
            priority = 'Medium',
            deadline,
            estimatedDuration = 30
        } = req.body;

        if (!title || !title.trim()) {
            return res.status(400).json({ message: 'Task title is required' });
        }

        const task = await Task.create({
            title: title.trim(),
            description,
            category,
            priority,
            deadline: deadline || undefined,
            estimatedDuration,
            user: req.user.userId
        });

        return res.status(201).json({
            message: 'Task created successfully',
            task
        });
    } catch (error) {
        return res.status(400).json({ message: error.message });
    }
};

const getTasks = async (req, res) => {
    try {
        const tasks = await Task.find({ user: req.user.userId })
            .sort({ createdAt: -1 });

        return res.status(200).json({ count: tasks.length, tasks });
    } catch (error) {
        return res.status(500).json({ message: 'Unable to fetch tasks' });
    }
};

const getPrioritizedTasks = async (req, res) => {
    try {
        const tasks = await Task.find({
            user: req.user.userId,
            status: { $ne: 'Completed' }
        });

        // Deadlines are stored at UTC midnight, so compare calendar dates in UTC
        const today = new Date();
        const now = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));

        const priorityPoints = { Low: 10, Medium: 20, High: 30 };

        const rankedTasks = tasks.map(task => {
            let score = priorityPoints[task.priority] || 10;
            const reasons = [`${task.priority} user priority`];

            if (task.deadline) {
                const deadline = new Date(task.deadline);
                deadline.setUTCHours(0, 0, 0, 0);
                const daysRemaining = Math.ceil(
                    (deadline.getTime() - now.getTime()) / 86400000
                );

                if (daysRemaining < 0) {
                    score += 50 + Math.min(Math.abs(daysRemaining), 10) * 2;
                    reasons.push(`Overdue by ${Math.abs(daysRemaining)} day(s)`);
                } else if (daysRemaining === 0) {
                    score += 40;
                    reasons.push('Due today');
                } else if (daysRemaining === 1) {
                    score += 35;
                    reasons.push('Due tomorrow');
                } else if (daysRemaining <= 3) {
                    score += 25;
                    reasons.push(`Due in ${daysRemaining} days`);
                } else if (daysRemaining <= 7) {
                    score += 15;
                    reasons.push(`Due in ${daysRemaining} days`);
                } else {
                    score += 5;
                    reasons.push('Deadline is more than a week away');
                }
            } else {
                reasons.push('No deadline set');
            }

            if (task.status === 'In Progress') {
                score += 5;
                reasons.push('Already in progress');
            }

            return {
                ...task.toObject(),
                priorityScore: score,
                priorityReason: reasons.join(' • ')
            };
        }).sort((a, b) => b.priorityScore - a.priorityScore);

        return res.status(200).json({
            count: rankedTasks.length,
            tasks: rankedTasks
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Unable to prioritize tasks'
        });
    }
};

const updateTask = async (req, res) => {
    try {
        const allowedFields = [
            'title',
            'description',
            'category',
            'priority',
            'status',
            'deadline',
            'estimatedDuration'
        ];

        const updates = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = field === 'title'
                    ? String(req.body[field]).trim()
                    : req.body[field];
            }
        }

        if (updates.title !== undefined && !updates.title) {
            return res.status(400).json({ message: 'Task title is required' });
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ message: 'No valid fields provided' });
        }

        const task = await Task.findOneAndUpdate(
            { _id: req.params.id, user: req.user.userId },
            updates,
            { returnDocument: 'after', runValidators: true }
        );

        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }

        return res.status(200).json({
            message: 'Task updated successfully',
            task
        });
    } catch (error) {
        return res.status(400).json({ message: error.message });
    }
};

const deleteTask = async (req, res) => {
    try {
        const task = await Task.findOneAndDelete({
            _id: req.params.id,
            user: req.user.userId
        });

        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }

        return res.status(200).json({ message: 'Task deleted successfully' });
    } catch (error) {
        return res.status(400).json({ message: error.message });
    }
};

module.exports = {
    createTask,
    getTasks,
    getPrioritizedTasks,
    updateTask,
    deleteTask
};
