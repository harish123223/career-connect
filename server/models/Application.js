// models/Application.js
// Mongoose schema for Job Applications

const mongoose = require('mongoose');

const ApplicationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
    },
    recruiterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    resume: {
      type: String, // Path to uploaded resume
      required: [true, 'Resume is required to apply'],
    },
    coverLetter: {
      type: String,
      maxlength: [1000, 'Cover letter cannot exceed 1000 characters'],
    },
    status: {
      type: String,
      enum: ['Applied', 'Under Review', 'Interview', 'Selected', 'Rejected'],
      default: 'Applied',
    },
    appliedDate: {
      type: Date,
      default: Date.now,
    },
    statusUpdatedAt: {
      type: Date,
      default: Date.now,
    },
    notes: {
      type: String, // Internal recruiter notes
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate applications - one user can apply once per job
ApplicationSchema.index({ userId: 1, jobId: 1 }, { unique: true });

module.exports = mongoose.model('Application', ApplicationSchema);
