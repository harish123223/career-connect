// controllers/authController.js
// Handles registration (with OTP), login, Firebase Google sign-in, profile management

const User = require('../models/User');
const OTP = require('../models/OTP');
const { generateToken } = require('../middleware/authMiddleware');
const { validationResult } = require('express-validator');
const { generateOTP, sendOTPEmail } = require('../config/emailService');
const { verifyFirebaseToken } = require('../config/firebaseAdmin');

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Step 1: Send OTP to email before registering
// @route   POST /api/auth/send-otp
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
const sendOTP = async (req, res) => {
  try {
    const { name, email, password, role, phone, companyName } = req.body;

    // Basic validation
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }
    if (role === 'admin') {
      return res.status(403).json({ success: false, message: 'Admin accounts cannot be self-registered.' });
    }

    // Check if email already registered
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'An account with this email already exists.' });
    }

    // Generate OTP
    const otp = generateOTP();

    // Delete any existing OTP for this email (upsert)
    await OTP.findOneAndDelete({ email: email.toLowerCase() });

    // Store OTP + pending user data
    await OTP.create({
      email: email.toLowerCase(),
      otp,
      userData: { name, email: email.toLowerCase(), password, role: role || 'jobseeker', phone, companyName },
    });

    // Send OTP email
    await sendOTPEmail(email, otp, name);

    res.status(200).json({
      success: true,
      message: `A 6-digit verification code has been sent to ${email}. Please check your inbox.`,
    });
  } catch (error) {
    console.error('Send OTP Error:', error);
    // If email sending fails, still let user know but give helpful message
    if (error.code === 'EAUTH' || error.responseCode === 535) {
      return res.status(500).json({
        success: false,
        message: 'Email sending failed. Please check server EMAIL configuration in .env',
      });
    }
    res.status(500).json({ success: false, message: 'Failed to send OTP. Please try again.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Step 2: Verify OTP and complete registration
// @route   POST /api/auth/verify-otp
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
const verifyOTPAndRegister = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ success: false, message: 'Email and OTP are required.' });
    }

    // Find OTP record
    const otpRecord = await OTP.findOne({ email: email.toLowerCase() });

    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: 'OTP expired or not found. Please request a new one.',
      });
    }

    // Check expiry
    if (new Date() > otpRecord.expiresAt) {
      await OTP.deleteOne({ _id: otpRecord._id });
      return res.status(400).json({ success: false, message: 'OTP has expired. Please request a new one.' });
    }

    // Verify OTP
    if (otpRecord.otp !== otp.trim()) {
      return res.status(400).json({ success: false, message: 'Invalid OTP. Please try again.' });
    }

    // Create the user
    const { userData } = otpRecord;
    const user = await User.create({
      name: userData.name,
      email: userData.email,
      password: userData.password,
      role: userData.role,
      phone: userData.phone || '',
      companyName: userData.companyName || '',
      isActive: true,
      isVerified: true,
    });

    // Clean up OTP
    await OTP.deleteOne({ _id: otpRecord._id });

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: 'Email verified! Account created successfully.',
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        profileImage: user.profileImage,
        companyName: user.companyName,
        isVerified: true,
      },
    });
  } catch (error) {
    console.error('Verify OTP Error:', error);
    res.status(500).json({ success: false, message: 'Server error during verification.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Resend OTP
// @route   POST /api/auth/resend-otp
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
const resendOTP = async (req, res) => {
  try {
    const { email } = req.body;

    const otpRecord = await OTP.findOne({ email: email.toLowerCase() });
    if (!otpRecord) {
      return res.status(400).json({ success: false, message: 'No pending registration found. Please register again.' });
    }

    const newOtp = generateOTP();
    otpRecord.otp = newOtp;
    otpRecord.expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await otpRecord.save();

    await sendOTPEmail(email, newOtp, otpRecord.userData.name);

    res.status(200).json({ success: true, message: 'New OTP sent to your email.' });
  } catch (error) {
    console.error('Resend OTP Error:', error);
    res.status(500).json({ success: false, message: 'Failed to resend OTP.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Login
// @route   POST /api/auth/login
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
const login = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res.status(401).json({ success: false, message: 'Your account has been deactivated. Contact support.' });
    }

    // Google-only accounts have no password
    if (!user.password) {
      return res.status(401).json({ success: false, message: 'This account uses Google Sign-In. Please use "Continue with Google".' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: 'Login successful!',
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        profileImage: user.profileImage,
        companyName: user.companyName,
        skills: user.skills,
        bio: user.bio,
        resume: user.resume,
        isVerified: user.isVerified,
      },
    });
  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({ success: false, message: 'Server error during login.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Firebase Google Sign-In — verify ID token, login/register user
// @route   POST /api/auth/google
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
const googleAuth = async (req, res) => {
  try {
    const { idToken, role } = req.body;

    if (!idToken) {
      return res.status(400).json({ success: false, message: 'Firebase ID token is required.' });
    }

    // Verify the Firebase ID token with firebase-admin
    let decoded;
    try {
      decoded = await verifyFirebaseToken(idToken);
    } catch (verifyErr) {
      return res.status(401).json({
        success: false,
        message: verifyErr.message || 'Invalid or expired Firebase token.',
      });
    }

    const { uid: googleId, email, name, picture } = decoded;

    if (!email) {
      return res.status(400).json({ success: false, message: 'Could not retrieve email from Google account.' });
    }

    // Find existing user or create a new one
    let user = await User.findOne({ email: email.toLowerCase() });
    let isNewUser = false;

    if (user) {
      // Existing user — attach googleId / picture if not already set
      let changed = false;
      if (!user.googleId)      { user.googleId = googleId; changed = true; }
      if (!user.profileImage)  { user.profileImage = picture || ''; changed = true; }
      if (changed) await user.save();
    } else {
      // New user — create account (no password needed for Google users)
      isNewUser = true;
      user = await User.create({
        name:         name || email.split('@')[0],
        email:        email.toLowerCase(),
        googleId,
        profileImage: picture || '',
        role:         role || 'jobseeker',
        isVerified:   true,   // Google-verified email, no OTP needed
        isActive:     true,
      });
    }

    if (!user.isActive) {
      return res.status(401).json({ success: false, message: 'Account deactivated. Contact support.' });
    }

    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: isNewUser ? 'Account created with Google!' : 'Google login successful!',
      token,
      isNewUser,
      user: {
        _id:          user._id,
        name:         user.name,
        email:        user.email,
        role:         user.role,
        phone:        user.phone,
        profileImage: user.profileImage,
        companyName:  user.companyName,
        skills:       user.skills,
        bio:          user.bio,
        resume:       user.resume,
        isVerified:   true,
      },
    });
  } catch (error) {
    console.error('Firebase Google Auth Error:', error);
    res.status(500).json({ success: false, message: 'Google authentication failed. Please try again.' });
  }
};


// ─────────────────────────────────────────────────────────────────────────────
// @desc    Get current logged-in user profile
// @route   GET /api/auth/profile
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    res.status(200).json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error fetching profile.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
const updateProfile = async (req, res) => {
  try {
    const {
      name, phone, bio, skills, education, experience,
      companyName, companyWebsite, companyDescription, companyLocation, industry,
    } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    if (name) user.name = name;
    if (phone) user.phone = phone;
    if (bio) user.bio = bio;
    if (skills) user.skills = Array.isArray(skills) ? skills : skills.split(',').map(s => s.trim());
    if (education) user.education = typeof education === 'string' ? JSON.parse(education) : education;
    if (experience) user.experience = typeof experience === 'string' ? JSON.parse(experience) : experience;
    if (companyName) user.companyName = companyName;
    if (companyWebsite) user.companyWebsite = companyWebsite;
    if (companyDescription) user.companyDescription = companyDescription;
    if (companyLocation) user.companyLocation = companyLocation;
    if (industry) user.industry = industry;

    // Resume → stored on local disk, build path manually
    if (req.files?.resume) user.resume = `/uploads/resumes/${req.files.resume[0].filename}`;
    else if (req.file?.fieldname === 'resume') user.resume = `/uploads/resumes/${req.file.filename}`;

    // Profile image → uploaded to Cloudinary, .path is the full Cloudinary URL
    if (req.files?.profileImage) user.profileImage = req.files.profileImage[0].path;
    else if (req.file?.fieldname === 'profileImage') user.profileImage = req.file.path;

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully!',
      user: {
        _id: user._id, name: user.name, email: user.email, role: user.role,
        phone: user.phone, profileImage: user.profileImage, bio: user.bio,
        skills: user.skills, education: user.education, experience: user.experience,
        resume: user.resume, companyName: user.companyName, companyWebsite: user.companyWebsite,
        companyDescription: user.companyDescription, companyLocation: user.companyLocation, industry: user.industry,
      },
    });
  } catch (error) {
    console.error('Update Profile Error:', error);
    res.status(500).json({ success: false, message: 'Server error updating profile.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Logout
// @route   POST /api/auth/logout
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
const logout = async (req, res) => {
  res.status(200).json({ success: true, message: 'Logged out successfully.' });
};

module.exports = { sendOTP, verifyOTPAndRegister, resendOTP, login, googleAuth, getProfile, updateProfile, logout };
