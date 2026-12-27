
const express = require('express');
const router = express.Router();

const {
  protect,
  authorize
} = require('../middleware/auth.middleware');

const {
  getDashboardStats,
  getMyAnalysisHistory
} = require('../controllers/dashboard.controller');

router.use(protect, authorize('JOB_SEEKER'));

router.get('/', getDashboardStats);
router.get('/history', getMyAnalysisHistory);

module.exports = router;
