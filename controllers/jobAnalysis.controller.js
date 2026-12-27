
const JobAnalysis = require('../models/jobAnalysis.model');
const mongoose = require('mongoose');

const analyzeJob = async (req, res) => {
  try {
    const {
      title,
      location,
      department,
      employment_type,
      salary_range,
      salary,
      experience_years,
      required_education,
      industry,
      function: jobFunction,
      company_profile,
      description,
      requirements,
      benefits,
      employer_requests_fee,
      fee_amount_inr,
      telecommuting,
      has_company_logo,
      has_questions
    } = req.body;

    if (
      typeof title !== 'string' ||
      !title.trim() ||
      typeof description !== 'string' ||
      !description.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Job title and job description are required.'
      });
    }

    if (typeof employer_requests_fee !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'Please specify whether the employer requests a recruitment fee.'
      });
    }

    const salaryValue =
      salary === null || salary === undefined || salary === ''
        ? null
        : Number(salary);

    if (
      salaryValue !== null &&
      (!Number.isFinite(salaryValue) || salaryValue < 0)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid monthly salary amount.'
      });
    }

    const experienceValue =
      experience_years === null ||
      experience_years === undefined ||
      experience_years === ''
        ? 0
        : Number(experience_years);

    if (
      !Number.isFinite(experienceValue) ||
      experienceValue < 0 ||
      experienceValue > 60
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please enter valid years of experience (0–60).'
      });
    }

    const feeValue = employer_requests_fee
      ? Number(fee_amount_inr)
      : 0;

    if (
      employer_requests_fee &&
      (!Number.isFinite(feeValue) || feeValue <= 0)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid recruitment fee amount.'
      });
    }

    const jobDetails = {
      title: title.trim(),
      location,
      department,
      employment_type,
      salary_range,
      salary: salaryValue,
      experience_years: experienceValue,
      required_education,
      industry,
      function: jobFunction,
      company_profile,
      description: description.trim(),
      requirements,
      benefits,
      employer_requests_fee,
      fee_amount_inr: feeValue,
      telecommuting,
      has_company_logo,
      has_questions
    };

    const mlPayload = {
      title: jobDetails.title,
      company_profile: company_profile || '',
      description: jobDetails.description,
      requirements: requirements || '',
      benefits: benefits || '',
      salary: salaryValue,
      experience_years: experienceValue,
      employer_requests_fee,
      fee_amount_inr: feeValue
    };

    const mlApiUrl =
      process.env.ML_API_URL || 'http://localhost:8000';

    const mlResponse = await fetch(
      `${mlApiUrl}/api/job-analysis`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(mlPayload),
        signal: AbortSignal.timeout(30000)
      }
    );

    let mlResult;

    try {
      mlResult = await mlResponse.json();
    } catch {
      console.error('ML service returned an invalid response.');

      return res.status(502).json({
        success: false,
        message: 'Invalid response received from the ML service.'
      });
    }

    if (!mlResponse.ok || mlResult.success === false) {
      console.error('ML service error:', mlResult);

      return res.status(502).json({
        success: false,
        message: 'The ML service could not analyze this job posting.'
      });
    }

    // Save the analysis under the authenticated user's ID.
    const savedAnalysis = await JobAnalysis.create({
      user: req.user._id,
      jobDetails,
      analysis: mlResult
    });

    return res.status(200).json({
      success: true,
      message: 'Job analysis completed successfully.',
      data: {
        id: savedAnalysis._id,
        jobDetails: savedAnalysis.jobDetails,
        analysis: savedAnalysis.analysis,
        createdAt: savedAnalysis.createdAt
      }
    });

  } catch (error) {
    console.error('Job analysis error:', error);

    if (
      error.name === 'TimeoutError' ||
      error.name === 'AbortError'
    ) {
      return res.status(504).json({
        success: false,
        message: 'Job analysis timed out. Please try again.'
      });
    }

    if (
      error.cause?.code === 'ECONNREFUSED' ||
      error.code === 'ECONNREFUSED'
    ) {
      return res.status(503).json({
        success: false,
        message: 'ML service is unavailable. Please try again later.'
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Something went wrong while analyzing the job.'
    });
  }
};

const getAnalysisById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid analysis ID.'
      });
    }

    // Only allow the logged-in user to access their own report.
    const savedAnalysis = await JobAnalysis.findOne({
      _id: id,
      user: req.user._id
    });

    if (!savedAnalysis) {
      return res.status(404).json({
        success: false,
        message: 'Analysis report not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Analysis report retrieved successfully.',
      data: {
        id: savedAnalysis._id,
        jobDetails: savedAnalysis.jobDetails,
        analysis: savedAnalysis.analysis,
        createdAt: savedAnalysis.createdAt
      }
    });

  } catch (error) {
    console.error('Get analysis error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve the analysis report.'
    });
  }
};

module.exports = { analyzeJob, getAnalysisById };

