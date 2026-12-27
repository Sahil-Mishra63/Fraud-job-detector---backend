
const mongoose = require('mongoose');

const jobAnalysisSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    jobDetails: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    },

    analysis: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    },

    isSaved: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

jobAnalysisSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('JobAnalysis', jobAnalysisSchema);
