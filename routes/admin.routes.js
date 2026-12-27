
const express = require('express');
const router = express.Router();

const {
  protect,
  authorize
} = require('../middleware/auth.middleware');

const {getAdminDashboardStats,getAllUsers,getAllAnalyses,getAnalysisById,updateUserStatus} = require('../controllers/admin.controller');

router.use(protect, authorize('ADMIN'));

router.get('/dashboard', getAdminDashboardStats);

router.get('/users', getAllUsers);

router.patch('/users/:id/status', updateUserStatus);

router.get('/analyses', getAllAnalyses);

router.get('/analyses/:id', getAnalysisById);

module.exports = router;
