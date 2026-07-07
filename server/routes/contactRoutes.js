// routes/contactRoutes.js
const express = require('express');
const router = express.Router();
const { sendContactMessage } = require('../controllers/contactController');

// POST /api/contact — public, no auth required
router.post('/', sendContactMessage);

module.exports = router;
