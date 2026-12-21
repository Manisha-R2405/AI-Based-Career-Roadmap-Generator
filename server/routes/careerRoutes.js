const express = require('express');
const { listCareers, getCareerById } = require('../controllers/careerController');

const router = express.Router();

// Careers catalog is readable publicly so landing page & pre-auth browsing work too
router.get('/', listCareers);
router.get('/:id', getCareerById);

module.exports = router;
