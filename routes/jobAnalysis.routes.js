
const express = require('express');
const router = express.Router();

const { analyzeJob, getAnalysisById } = require('../controllers/jobAnalysis.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

router.post('/', protect, authorize('JOB_SEEKER'), analyzeJob);
router.get('/:id', protect, authorize('JOB_SEEKER'), getAnalysisById);

module.exports = router;
