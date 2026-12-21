const express = require('express');
const { analyzeSkills } = require('../controllers/skillController');
const { authenticateToken } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/analyze', authenticateToken, analyzeSkills);

module.exports = router;
