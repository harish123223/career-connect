// models/Job.js
// Mongoose schema for Job postings

const mongoose = require('mongoose');

const JobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Job description is required'],
    },
    requirements: {
      type: String,
    },
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    jobType: {
      type: String,
      enum: ['Full-time', 'Part-time', 'Remote', 'Internship', 'Contract', 'Freelance'],
      default: 'Full-time',
    },
    salary: {
      min: { type: Number },
      max: { type: Number },
      currency: { type: String, default: 'INR' },
      display: { type: String }, // e.g., "₹5L - ₹10L"
    },
    experience: {
      type: String,
      enum: ['Fresher', '0-1 years', '1-3 years', '3-5 years', '5-10 years', '10+ years'],
      default: 'Fresher',
    },
    skills: [{ type: String }],
    category: {
      type: String,
      enum: [
        'Technology',
        'Marketing',
        'Finance',
        'Healthcare',
        'Education',
        'Design',
        'Sales',
        'Engineering',
        'Customer Service',
        'Other',
      ],
      default: 'Technology',
    },
    openings: {
      type: Number,
      default: 1,
    },
    deadline: {
      type: Date,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    // Reference to Recruiter who posted the job
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isSample: { type:Boolean, default:false },
    applicationCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Index for search performance
JobSchema.index({ title: 'text', description: 'text', company: 'text' });
JobSchema.index({ location: 1, category: 1, experience: 1 });

module.exports = mongoose.model('Job', JobSchema);
