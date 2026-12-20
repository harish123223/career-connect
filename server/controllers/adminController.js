// controllers/adminController.js
// Admin dashboard analytics and management

const User = require('../models/User');
const Job = require('../models/Job');
const Application = require('../models/Application');
const Notification = require('../models/Notification');

// @desc    Get admin dashboard analytics
// @route   GET /api/admin/dashboard
// @access  Private (Admin)
const getDashboard = async (req, res) => {
  try {
    const [
      totalUsers,
      totalJobSeekers,
      totalRecruiters,
      totalJobs,
      activeJobs,
      totalApplications,
      recentUsers,
      recentJobs,
      applicationsByStatus,
      jobsByCategory,
    ] = await Promise.all([
      User.countDocuments({ role: { $ne: 'admin' } }),
      User.countDocuments({ role: 'jobseeker' }),
      User.countDocuments({ role: 'recruiter' }),
      Job.countDocuments(),
      Job.countDocuments({ isActive: true }),
      Application.countDocuments(),
      User.find({ role: { $ne: 'admin' } })
        .select('name email role createdAt isActive')
        .sort({ createdAt: -1 })
        .limit(5),
      Job.find()
        .populate('createdBy', 'name companyName')
        .sort({ createdAt: -1 })
        .limit(5),
      Application.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Job.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 6 },
      ]),
    ]);

    res.status(200).json({
      success: true,
      analytics: {
        totalUsers,
        totalJobSeekers,
        totalRecruiters,
        totalJobs,
        activeJobs,
        totalApplications,
      },
      recentUsers,
      recentJobs,
      applicationsByStatus,
      jobsByCategory,
    });
  } catch (error) {
    console.error('Admin Dashboard Error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching dashboard data.' });
  }
};

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private (Admin)
const getAllUsers = async (req, res) => {
  try {
    const { role, page = 1, limit = 20, search } = req.query;
    const filter = {};
    const literal=String(search||'').slice(0,150).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');

    if (role) filter.role = role;
    if (search) {
      filter.$or = [
        { name: { $regex: literal, $options: 'i' } },
        { email: { $regex: literal, $options: 'i' } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      User.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      total,
      pages: Math.ceil(total / parseInt(limit)),
      currentPage: parseInt(page),
      users,
    });
  } catch (error) {
    console.error('Admin Get Users Error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching users.' });
  }
};

// @desc    Get all jobs (admin view)
// @route   GET /api/admin/jobs
// @access  Private (Admin)
const getAllJobs = async (req, res) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const filter = {};
    const literal=String(search||'').slice(0,150).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');

    if (search) {
      filter.$or = [
        { title: { $regex: literal, $options: 'i' } },
        { company: { $regex: literal, $options: 'i' } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [jobs, total] = await Promise.all([
      Job.find(filter)
        .populate('createdBy', 'name email companyName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Job.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      total,
      pages: Math.ceil(total / parseInt(limit)),
      currentPage: parseInt(page),
      jobs,
    });
  } catch (error) {
    console.error('Admin Get Jobs Error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching jobs.' });
  }
};

// @desc    Delete a user (admin)
// @route   DELETE /api/admin/user/:id
// @access  Private (Admin)
const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (user.role === 'admin' || user.sampleOwner) {
      return res.status(403).json({ success: false, message: 'This account is protected.' });
    }

    // Remove all associated data
    const applied = await Application.distinct('jobId', {userId:user._id});
    await Application.deleteMany({$or:[{userId:user._id},{recruiterId:user._id}]});
    for (const jobId of applied) {
      await Job.updateOne({_id:jobId},{$set:{applicationCount:await Application.countDocuments({jobId})}});
    }
    await require('mongoose').model('Resume').deleteMany({owner:user._id});
    await require('../models/Message').deleteMany({$or:[{sender:user._id},{receiver:user._id}]});
    await Job.deleteMany({ createdBy: user._id });
    await Notification.deleteMany({ userId: user._id });
    await user.deleteOne();

    res.status(200).json({ success: true, message: 'User and all associated data deleted.' });
  } catch (error) {
    console.error('Admin Delete User Error:', error);
    res.status(500).json({ success: false, message: 'Server error deleting user.' });
  }
};

// @desc    Delete a job (admin)
// @route   DELETE /api/admin/job/:id
// @access  Private (Admin)
const deleteJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found.' });
    }

    await Application.deleteMany({ jobId: job._id });
    await job.deleteOne();

    res.status(200).json({ success: true, message: 'Job and all applications deleted.' });
  } catch (error) {
    console.error('Admin Delete Job Error:', error);
    res.status(500).json({ success: false, message: 'Server error deleting job.' });
  }
};

// @desc    Toggle user active status
// @route   PUT /api/admin/user/:id/toggle
// @access  Private (Admin)
const toggleUserStatus = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (user.role === 'admin' || user.sampleOwner) return res.status(403).json({message:'This account is protected.'});
    user.isActive = !user.isActive;
    await user.save();

    res.status(200).json({
      success: true,
      message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully.`,
      isActive: user.isActive,
    });
  } catch (error) {
    console.error('Toggle User Status Error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { getDashboard, getAllUsers, getAllJobs, deleteUser, deleteJob, toggleUserStatus };
