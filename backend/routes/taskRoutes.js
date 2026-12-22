const express = require('express');
const router = express.Router();

const protect = require('../middleware/authMiddleware');
const {
    createTask,
    getTasks,
    getPrioritizedTasks,
    updateTask,
    deleteTask
} = require('../controllers/taskController');

router.get('/prioritized', protect, getPrioritizedTasks);
router.post('/', protect, createTask);
router.get('/', protect, getTasks);
router.put('/:id', protect, updateTask);
router.delete('/:id', protect, deleteTask);

module.exports = router;
