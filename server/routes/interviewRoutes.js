const express = require('express');
const {
  getQuestionsByCareer,
  submitInterview,
  getInterviewHistory,
  getInterviewAttemptById,
} = require('../controllers/interviewController');
const { authenticateToken } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken);
router.get('/questions/:careerId', getQuestionsByCareer);
router.post('/submit', submitInterview);
router.get('/history', getInterviewHistory);
router.get('/history/:attemptId', getInterviewAttemptById);

module.exports = router;
