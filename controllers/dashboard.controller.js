
const JobAnalysis = require('../models/jobAnalysis.model');

const getDashboardStats = async (req, res) => {
  try {
    const userId = req.user._id;

    const [
      totalJobsAnalyzed,
      genuinePostings,
      potentiallyFraudulent,
      savedReports,
      recentAnalyses
    ] = await Promise.all([
      JobAnalysis.countDocuments({ user: userId }),

      JobAnalysis.countDocuments({
        user: userId,
        'analysis.job_text_analysis.label': 'LIKELY_GENUINE'
      }),

      JobAnalysis.countDocuments({
        user: userId,
        'analysis.job_text_analysis.label': 'FRAUDULENT'
      }),

      JobAnalysis.countDocuments({
        user: userId,
        isSaved: true
      }),

      JobAnalysis.find({ user: userId })
        .select('jobDetails.title jobDetails.location jobDetails.company_profile analysis createdAt isSaved')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean()
    ]);

    return res.status(200).json({
      success: true,
      message: 'Dashboard data retrieved successfully.',
      data: {
        stats: {
          totalJobsAnalyzed,
          genuinePostings,
          potentiallyFraudulent,
          savedReports
        },
        recentAnalyses
      }
    });

  } catch (error) {
    console.error('Dashboard stats error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve dashboard data.'
    });
  }
};

const getMyAnalysisHistory = async (req, res) => {
  try {
    const userId = req.user._id;

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, parseInt(req.query.limit, 10) || 10)
    );

    const skip = (page - 1) * limit;

    const [analyses, totalRecords] = await Promise.all([
      JobAnalysis.find({ user: userId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      JobAnalysis.countDocuments({ user: userId })
    ]);

    return res.status(200).json({
      success: true,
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
    console.error('Analysis history error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve analysis history.'
    });
  }
};

module.exports = {
  getDashboardStats,
  getMyAnalysisHistory
};
