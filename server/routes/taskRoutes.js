const express = require('express');
const { completeTask, pendingTask } = require('../controllers/taskController');
const { authenticateToken } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken);
router.put('/:id/complete', completeTask);
router.put('/:id/pending', pendingTask);

module.exports = router;
