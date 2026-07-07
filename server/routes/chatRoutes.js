// routes/chatRoutes.js
const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { getContacts, getHistory, getUnreadCount } = require('../controllers/chatController');

router.get('/contacts',         protect, getContacts);
router.get('/history/:userId',  protect, getHistory);
router.get('/unread-count',     protect, getUnreadCount);

module.exports = router;
