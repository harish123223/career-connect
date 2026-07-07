// routes/jobRoutes.js
const express = require('express');
const router = express.Router();
const {
  getJobs, getJobById, createJob, updateJob, deleteJob, getMyJobs, getFeaturedJobs
} = require('../controllers/jobController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

// Public routes
router.get('/', getJobs);
router.get('/featured', getFeaturedJobs);

// Protected routes
router.get('/my', protect, authorize('recruiter', 'admin'), getMyJobs);
router.post('/', protect, authorize('recruiter'), createJob);

// Param routes (must be after named routes)
router.get('/:id', getJobById);
router.put('/:id', protect, authorize('recruiter', 'admin'), updateJob);
router.delete('/:id', protect, authorize('recruiter', 'admin'), deleteJob);

module.exports = router;
