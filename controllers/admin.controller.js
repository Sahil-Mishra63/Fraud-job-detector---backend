
const mongoose = require('mongoose');
const User = require('../models/user.model');
const JobAnalysis = require('../models/jobAnalysis.model');

const getAdminDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalAnalyses,
      potentiallyFraudulent,
      genuinePostings,
      highRiskAnalyses,
      feeWarnings,
      recentAnalyses
    ] = await Promise.all([
      User.countDocuments({ role: 'JOB_SEEKER' }),

      JobAnalysis.countDocuments(),

      JobAnalysis.countDocuments({
        'analysis.job_text_analysis.label': 'FRAUDULENT'
      }),

      JobAnalysis.countDocuments({
        'analysis.job_text_analysis.label': 'LIKELY_GENUINE'
      }),

      JobAnalysis.countDocuments({
        'analysis.overall_status': 'HIGH RISK'
      }),

      JobAnalysis.countDocuments({
        'analysis.recruitment_fee_flag': true
      }),

      JobAnalysis.find()
        .populate('user', 'name email')
        .select('user jobDetails.title jobDetails.location analysis.overall_status analysis.overall_risk_score analysis.job_text_analysis.label createdAt')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean()
    ]);

    return res.status(200).json({
      success: true,
      message: 'Admin dashboard data retrieved successfully.',
      data: {
        stats: {
          totalUsers,
          totalAnalyses,
          potentiallyFraudulent,
          genuinePostings,
          highRiskAnalyses,
          feeWarnings
        },
        recentAnalyses
      }
    });

  } catch (error) {
    console.error('Admin dashboard error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve admin dashboard data.'
    });
  }
};



const getAllUsers = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);

    const limit = Math.min(
      50,
      Math.max(1, parseInt(req.query.limit, 10) || 10)
    );

    const skip = (page - 1) * limit;

    const [users, totalRecords] = await Promise.all([
      User.find({ role: 'JOB_SEEKER' })
        .select('name email role isActive createdAt')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      User.countDocuments({ role: 'JOB_SEEKER' })
    ]);

    return res.status(200).json({
      success: true,
      message: 'Users retrieved successfully.',
      data: {
        users,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(totalRecords / limit),
          totalRecords,
          limit
        }
      }
    });

  } catch (error) {
    console.error('Admin users error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve users.'
    });
  }
};



const getAllAnalyses = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);

    const limit = Math.min(
      50,
      Math.max(1, parseInt(req.query.limit, 10) || 10)
    );

    const skip = (page - 1) * limit;

    const [analyses, totalRecords] = await Promise.all([
      JobAnalysis.find()
        .populate('user', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      JobAnalysis.countDocuments()
    ]);

    return res.status(200).json({
      success: true,
      message: 'All job analyses retrieved successfully.',
      data: {
        analyses,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(totalRecords / limit),
          totalRecords,
          limit
        }
      }
    });

  } catch (error) {
    console.error('Admin analyses error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve job analyses.'
    });
  }
};



const getAnalysisById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid analysis ID.'
      });
    }

    const analysis = await JobAnalysis.findById(id)
      .populate('user', 'name email')
      .lean();

    if (!analysis) {
      return res.status(404).json({
        success: false,
        message: 'Analysis report not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Analysis report retrieved successfully.',
      data: analysis
    });

  } catch (error) {
    console.error('Admin analysis detail error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve analysis report.'
    });
  }
};



const updateUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID.'
      });
    }

    if (typeof isActive !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'isActive must be true or false.'
      });
    }

    const user = await User.findOneAndUpdate(
      {
        _id: id,
        role: 'JOB_SEEKER'
      },
      { isActive },
      {
        new: true,
        runValidators: true
      }
    ).select('name email role isActive');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Job seeker account not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: `User account ${isActive ? 'activated' : 'deactivated'} successfully.`,
      data: user
    });

  } catch (error) {
    console.error('Update user status error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to update user status.'
    });
  }
};


module.exports = {
  getAdminDashboardStats,
  getAllUsers,
  getAllAnalyses,
  getAnalysisById,
  updateUserStatus
};
