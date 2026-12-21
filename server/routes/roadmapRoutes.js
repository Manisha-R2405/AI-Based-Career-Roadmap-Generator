const express = require('express');
const {
  generateRoadmap,
  listRoadmaps,
  getRoadmapById,
  deleteRoadmap,
  downloadRoadmapPdf,
} = require('../controllers/roadmapController');
const { authenticateToken } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken);
router.post('/generate', generateRoadmap);
router.get('/', listRoadmaps);
router.get('/:id/pdf', downloadRoadmapPdf);
router.get('/:id', getRoadmapById);
router.delete('/:id', deleteRoadmap);

module.exports = router;
