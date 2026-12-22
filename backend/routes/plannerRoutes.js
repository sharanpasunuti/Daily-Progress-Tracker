
const express = require('express');
const router = express.Router();

const protect = require('../middleware/authMiddleware');

const {
    createSchedule,
    getSchedules,
    updateSchedule,
    deleteSchedule
} = require('../controllers/plannerController');

router.post('/', protect, createSchedule);
router.get('/', protect, getSchedules);
router.put('/:id', protect, updateSchedule);
router.delete('/:id', protect, deleteSchedule);

module.exports = router;
