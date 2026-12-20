// routes/authRoutes.js
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  sendOTP, verifyOTPAndRegister, resendOTP,
  login, googleAuth, getProfile, updateProfile, logout
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { uploadMultiple } = require('../middleware/uploadMiddleware');

const loginValidation = [
  body('email').trim().isEmail().withMessage('Valid email is required'),
  body('password').isString().notEmpty().withMessage('Password is required'),
];

// OTP-based registration flow
router.get('/options', (_req, res) => res.json({
  registration: process.env.REGISTRATION_VERIFICATION === 'google' ? 'google' : 'otp',
  firebaseProjectId: process.env.FIREBASE_PROJECT_ID || undefined,
}));
router.post('/send-otp', sendOTP);
router.post('/verify-otp', verifyOTPAndRegister);
router.post('/resend-otp', resendOTP);

// Auth
router.post('/login', loginValidation, login);
router.post('/google', googleAuth);
router.get('/profile', protect, getProfile);
router.put('/profile', protect, uploadMultiple, updateProfile);
router.post('/logout', protect, logout);

module.exports = router;
