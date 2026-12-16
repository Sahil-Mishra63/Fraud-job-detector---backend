
const analyzeJob = async (req, res) => {
  try {
    const {
      jobTitle,
      companyName,
      jobDescription,
      jobLocation,
      employmentType,
      salaryRange,
      requiredSkills,
      benefits,
      companyWebsite,
      recruiterEmail,
      applicationInstructions
    } = req.body;

    if (!jobTitle || !companyName || !jobDescription) {
      return res.status(400).json({
        success: false,
        message: 'Job title, company name and job description are required.'
      });
    }

    const jobData = {
      jobTitle: jobTitle.trim(),
      companyName: companyName.trim(),
      jobDescription: jobDescription.trim(),
      jobLocation,
      employmentType,
      salaryRange,
      requiredSkills,
      benefits,
      companyWebsite,
      recruiterEmail,
      applicationInstructions
    };

    return res.status(200).json({
      success: true,
      message: 'Job details received successfully.',
      data: jobData
    });

  } catch (error) {
    console.error('Job analysis error:', error);

    return res.status(500).json({
      success: false,
      message: 'Something went wrong while processing the job details.'
    });
  }
};

module.exports = { analyzeJob };
