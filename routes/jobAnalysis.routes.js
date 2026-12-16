
const express = require('express');
const router = express.Router();

const { analyzeJob } = require('../controllers/jobAnalysis.controller');

router.post('/', analyzeJob);

module.exports = router;
