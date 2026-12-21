const express = require('express');
const { getProfile, upsertProfile } = require('../controllers/profileController');
const { authenticateToken } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken);
router.get('/', getProfile);
router.post('/', upsertProfile);
router.put('/', upsertProfile);

module.exports = router;
