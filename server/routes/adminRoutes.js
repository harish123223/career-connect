// routes/adminRoutes.js
const express = require('express');
const router = express.Router();
const {
  getDashboard, getAllUsers, getAllJobs, deleteUser, deleteJob, toggleUserStatus
} = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

// All admin routes require authentication + admin role
router.use(protect, authorize('admin'));

router.get('/dashboard', getDashboard);
router.get('/users', getAllUsers);
router.get('/jobs', getAllJobs);
router.delete('/user/:id', deleteUser);
router.delete('/job/:id', deleteJob);
router.put('/user/:id/toggle', toggleUserStatus);

module.exports = router;
