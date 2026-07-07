// routes/applicationRoutes.js
const express = require('express');
const router = express.Router();
const {
  applyForJob, getMyApplications, getJobApplications,
  updateApplicationStatus, getAllApplications
} = require('../controllers/applicationController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { uploadResume } = require('../middleware/uploadMiddleware');

router.get('/', protect, authorize('admin'), getAllApplications);
router.get('/my', protect, authorize('jobseeker'), getMyApplications);
router.post('/apply/:jobId', protect, authorize('jobseeker'), uploadResume, applyForJob);
router.get('/job/:jobId', protect, authorize('recruiter', 'admin'), getJobApplications);
router.put('/status/:applicationId', protect, authorize('recruiter', 'admin'), updateApplicationStatus);

module.exports = router;
