
const express = require('express');
const router = express.Router();

const protect = require('../middleware/authMiddleware');

const {
    startTimer,
    pauseTimer,
    resumeTimer,
    stopTimer,
    getSessions,
    getFocusSummary
} = require('../controllers/focusController');

router.post('/start', protect, startTimer);
router.get('/summary', protect, getFocusSummary);
router.get('/', protect, getSessions);

router.patch('/:id/pause', protect, pauseTimer);
router.patch('/:id/resume', protect, resumeTimer);
router.patch('/:id/stop', protect, stopTimer);

module.exports = router;
