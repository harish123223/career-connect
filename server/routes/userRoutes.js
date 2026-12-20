// routes/userRoutes.js
const express = require('express');
const router = express.Router();
const {
  getUsers, getUserById, updateUser,
  getNotifications, markNotificationsRead
} = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

// Notification routes
router.get('/notifications', protect, getNotifications);
router.put('/notifications/read', protect, markNotificationsRead);

// User CRUD (admin)
router.get('/', protect, authorize('admin'), getUsers);
router.get('/:id', protect, getUserById);
router.put('/:id', protect, authorize('admin'), updateUser);
router.delete('/:id', protect, authorize('admin'), require('../controllers/adminController').deleteUser);

module.exports = router;
