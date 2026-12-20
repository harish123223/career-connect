// controllers/applicationController.js
// Handles job applications - apply, view, status updates

const Application = require('../models/Application');
const Job = require('../models/Job');
const Notification = require('../models/Notification');

// @desc    Apply for a job
// @route   POST /api/applications/apply/:jobId
// @access  Private (Job Seeker only)
const applyForJob = async (req, res) => {
  try {
    const { jobId } = req.params;
    const { coverLetter } = req.body;

    // Check job exists and is active
    const job = await Job.findById(jobId);
    if (!job || !job.isActive) {
      return res.status(404).json({ success: false, message: 'Job not found or no longer active.' });
    }

    // Check user has a resume
    const resumePath = req.user.resume;
    if (coverLetter && (typeof coverLetter !== 'string' || coverLetter.length>1000)) {
      return res.status(400).json({message:'Limit the cover letter to 1,000 characters.'});
    }
    if (!job.isSample && !resumePath && !req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a resume before applying.',
      });
    }

    // Check for duplicate application
    const existing = await Application.findOne({ userId: req.user._id, jobId });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'You have already applied for this job.',
      });
    }

    // Use uploaded file or existing resume
    const resume = job.isSample ? '/example-resume.txt' : req.file
      ? await require('../models/Resume').saveResume(req.user._id,req.file)
      : resumePath;

    const application = await Application.create({
      userId: req.user._id,
      jobId,
      recruiterId: job.createdBy,
      resume,
      coverLetter,
      status: 'Applied',
    });

    // Update job application count
    await Job.findByIdAndUpdate(jobId, { $inc: { applicationCount: 1 } });

    // Notify the job seeker
    await Notification.create({
      userId: req.user._id,
      message: `Your application for "${job.title}" at ${job.company} has been submitted successfully.`,
      type: 'application',
      link: `/applications`,
    });

    // The practice recruiter has no login. Send those reviews to administrators.
    const reviewers = job.isSample
      ? await require('../models/User').find({role:'admin',isActive:true}).distinct('_id')
      : [job.createdBy];
    if (reviewers.length) await Notification.insertMany(reviewers.map(userId => ({
      userId,
      message: `New application received for "${job.title}" from ${req.user.name}.`,
      type:'application',
      link: `/${job.isSample ? 'admin' : 'recruiter'}/applicants/${jobId}`,
    })));

    await application.populate([
      { path: 'userId', select: 'name email profileImage' },
      { path: 'jobId', select: 'title company location' },
    ]);

    res.status(201).json({
      success: true,
      message: 'Application submitted successfully!',
      application,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'You have already applied for this job.',
      });
    }
    console.error('Apply Job Error:', error);
    res.status(500).json({ success: false, message: 'Server error submitting application.' });
  }
};

// @desc    Get current user's applications
// @route   GET /api/applications/my
// @access  Private (Job Seeker)
const getMyApplications = async (req, res) => {
  try {
    const applications = await Application.find({ userId: req.user._id }).select('-notes')
      .populate('jobId', 'title company location jobType salary category createdAt isActive')
      .populate('recruiterId', 'name companyName email')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: applications.length, applications });
  } catch (error) {
    console.error('Get My Applications Error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching applications.' });
  }
};

// @desc    Get all applicants for a specific job (recruiter view)
// @route   GET /api/applications/job/:jobId
// @access  Private (Recruiter who owns job, or Admin)
const getJobApplications = async (req, res) => {
  try {
    const { jobId } = req.params;

    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found.' });
    }

    // Recruiters can only see applicants for their own jobs
    if (req.user.role === 'recruiter' && job.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    const applications = await Application.find({ jobId })
      .populate('userId', 'name email phone profileImage skills education experience resume bio')
      .populate('jobId', 'title company location')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, job, count: applications.length, applications });
  } catch (error) {
    console.error('Get Job Applications Error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching applicants.' });
  }
};

// @desc    Update application status (recruiter action)
// @route   PUT /api/applications/status/:applicationId
// @access  Private (Recruiter)
const updateApplicationStatus = async (req, res) => {
  try {
    const { status, notes } = req.body;
    const validStatuses = ['Applied', 'Under Review', 'Interview', 'Selected', 'Rejected'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value.' });
    }

    const application = await Application.findById(req.params.applicationId)
      .populate('jobId', 'title company createdBy')
      .populate('userId', 'name email');

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found.' });
    }

    // Only the recruiter who owns the job can update status
    if (
      req.user.role === 'recruiter' &&
      application.recruiterId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this application.' });
    }

    if (!application.jobId || !application.userId) return res.status(404).json({message:'Application no longer available.'});
    const oldStatus = application.status;
    application.status = status;
    application.statusUpdatedAt = new Date();
    if (notes) application.notes = notes;

    await application.save();

    // Send notification to applicant if status changed
    if (oldStatus !== status) {
      const statusMessages = {
        'Under Review': `Your application for "${application.jobId.title}" is now under review.`,
        'Interview': `Congratulations! You've been shortlisted for an interview for "${application.jobId.title}".`,
        'Selected': `Great news! You've been selected for "${application.jobId.title}" at ${application.jobId.company}!`,
        'Rejected': `Your application for "${application.jobId.title}" was not selected this time. Keep applying!`,
      };

      if (statusMessages[status]) {
        await Notification.create({
          userId: application.userId._id,
          message: statusMessages[status],
          type: 'status',
          link: `/applications`,
        });
      }
    }

    res.status(200).json({
      success: true,
      message: `Application status updated to "${status}".`,
      application,
    });
  } catch (error) {
    console.error('Update Status Error:', error);
    res.status(500).json({ success: false, message: 'Server error updating status.' });
  }
};

// @desc    Get all applications (Admin)
// @route   GET /api/applications
// @access  Private (Admin)
const getAllApplications = async (req, res) => {
  try {
    const applications = await Application.find()
      .populate('userId', 'name email')
      .populate('jobId', 'title company')
      .populate('recruiterId', 'name companyName')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: applications.length, applications });
  } catch (error) {
    console.error('Get All Applications Error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = {
  applyForJob,
  getMyApplications,
  getJobApplications,
  updateApplicationStatus,
  getAllApplications,
};
