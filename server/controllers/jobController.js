// controllers/jobController.js
// Handles job posting, searching, filtering, editing, deletion

const Job = require('../models/Job');
const Application = require('../models/Application');

// @desc    Get all jobs with search and filters
// @route   GET /api/jobs
// @access  Public
const getJobs = async (req, res) => {
  try {
    const {
      search: query,
      location: place,
      category,
      experience,
      jobType,
      salaryMin,
      salaryMax,

      sortBy = 'createdAt',
    } = req.query;

    const escape=value=>String(value||'').trim().slice(0,150).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    const search=escape(query);
    const location=escape(place);
    const page=Math.max(1,parseInt(req.query.page)||1);
    const limit=Math.min(100,Math.max(1,parseInt(req.query.limit)||10));
    // Build filter object
    const filter = { isActive: true };

    // Text search (title, company, description)
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { skills: { $in: [new RegExp(search, 'i')] } },
      ];
    }

    // Location filter
    if (location) {
      filter.location = { $regex: location, $options: 'i' };
    }

    // Category filter
    if (category && category !== 'All') {
      filter.category = category;
    }

    // Experience filter
    if (experience && experience !== 'All') {
      filter.experience = experience;
    }

    // Job type filter
    if (jobType && jobType !== 'All') {
      filter.jobType = jobType;
    }

    // Salary range filter
    if (salaryMin || salaryMax) {
      if (salaryMin) filter['salary.min'] = { $gte: parseInt(salaryMin) };
      if (salaryMax) filter['salary.max'] = { $lte: parseInt(salaryMax) };
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Sort options
    const sortOptions = {};
    if (sortBy === 'newest') sortOptions.createdAt = -1;
    else if (sortBy === 'oldest') sortOptions.createdAt = 1;
    else if (sortBy === 'salary') sortOptions['salary.min'] = -1;
    else sortOptions.createdAt = -1; // Default

    const [jobs, total] = await Promise.all([
      Job.find(filter)
        .populate('createdBy', 'name email companyName profileImage companyWebsite')
        .sort(sortOptions)
        .skip(skip)
        .limit(parseInt(limit)),
      Job.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: jobs.length,
      total,
      pages: Math.ceil(total / parseInt(limit)),
      currentPage: parseInt(page),
      jobs,
    });
  } catch (error) {
    console.error('Get Jobs Error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching jobs.' });
  }
};

// @desc    Get single job by ID
// @route   GET /api/jobs/:id
// @access  Public
const getJobById = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate('createdBy', 'name email companyName profileImage companyWebsite companyDescription companyLocation industry');

    if (!job || !job.isActive) {
      return res.status(404).json({ success: false, message: 'Job not found.' });
    }

    res.status(200).json({ success: true, job });
  } catch (error) {
    console.error('Get Job By ID Error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching job.' });
  }
};

// @desc    Create a new job
// @route   POST /api/jobs
// @access  Private (Recruiter only)
const createJob = async (req, res) => {
  try {
    const {
      title, description, requirements, location, jobType,
      salary, experience, skills, category, openings, deadline,
    } = req.body;

    // Get company name from recruiter's profile
    const company = req.body.company || req.user.companyName || req.user.name;

    const job = await Job.create({
      title,
      description,
      requirements,
      company,
      location,
      jobType: jobType || 'Full-time',
      salary: typeof salary === 'string' ? JSON.parse(salary) : salary,
      experience: experience || 'Fresher',
      skills: Array.isArray(skills) ? skills : (skills ? skills.split(',').map(s => s.trim()) : []),
      category: category || 'Technology',
      openings: openings || 1,
      deadline: deadline || null,
      createdBy: req.user._id,
    });

    await job.populate('createdBy', 'name email companyName');

    res.status(201).json({
      success: true,
      message: 'Job posted successfully!',
      job,
    });
  } catch (error) {
    console.error('Create Job Error:', error);
    res.status(500).json({ success: false, message: 'Server error creating job.' });
  }
};

// @desc    Update a job
// @route   PUT /api/jobs/:id
// @access  Private (Job owner or Admin)
const updateJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found.' });
    }

    // Check ownership (admin can edit any job)
    if (job.createdBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this job.',
      });
    }

    const {
      title, description, requirements, location, jobType,
      salary, experience, skills, category, openings, deadline, isActive,
    } = req.body;

    if (job.isSample) return res.status(403).json({message:'Practice listings cannot be converted to real openings.'});
    // Update only provided fields
    if (req.body.company) job.company=req.body.company;
    if (title) job.title = title;
    if (description) job.description = description;
    if (requirements!==undefined) job.requirements = requirements;
    if (location) job.location = location;
    if (jobType) job.jobType = jobType;
    if (salary) job.salary = typeof salary === 'string' ? JSON.parse(salary) : salary;
    if (experience) job.experience = experience;
    if (skills) job.skills = Array.isArray(skills) ? skills : skills.split(',').map(s => s.trim());
    if (category) job.category = category;
    if (openings) job.openings = openings;
    if (deadline!==undefined) job.deadline = deadline || null;
    if (isActive !== undefined) job.isActive = isActive;

    await job.save();
    await job.populate('createdBy', 'name email companyName');

    res.status(200).json({
      success: true,
      message: 'Job updated successfully!',
      job,
    });
  } catch (error) {
    console.error('Update Job Error:', error);
    res.status(500).json({ success: false, message: 'Server error updating job.' });
  }
};

// @desc    Delete a job
// @route   DELETE /api/jobs/:id
// @access  Private (Job owner or Admin)
const deleteJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found.' });
    }

    // Check ownership
    if (job.createdBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this job.',
      });
    }

    // Delete associated applications too
    await Application.deleteMany({ jobId: job._id });
    await job.deleteOne();

    res.status(200).json({ success: true, message: 'Job deleted successfully.' });
  } catch (error) {
    console.error('Delete Job Error:', error);
    res.status(500).json({ success: false, message: 'Server error deleting job.' });
  }
};

// @desc    Get recruiter's own jobs
// @route   GET /api/jobs/my
// @access  Private (Recruiter)
const getMyJobs = async (req, res) => {
  try {
    const jobs = await Job.find({ createdBy: req.user._id })
      .sort({ createdAt: -1 });

    // Get application count for each job
    const jobsWithCount = await Promise.all(
      jobs.map(async (job) => {
        const count = await Application.countDocuments({ jobId: job._id });
        return { ...job.toObject(), applicationCount: count };
      })
    );

    res.status(200).json({ success: true, jobs: jobsWithCount });
  } catch (error) {
    console.error('Get My Jobs Error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching your jobs.' });
  }
};

// @desc    Get featured/recent jobs for homepage
// @route   GET /api/jobs/featured
// @access  Public
const getFeaturedJobs = async (req, res) => {
  try {
    const jobs = await Job.find({ isActive: true })
      .populate('createdBy', 'name companyName profileImage')
      .sort({ createdAt: -1 })
      .limit(6);

    res.status(200).json({ success: true, jobs });
  } catch (error) {
    console.error('Get Featured Jobs Error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { getJobs, getJobById, createJob, updateJob, deleteJob, getMyJobs, getFeaturedJobs };
