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

    if (process.env.REGISTRATION_VERIFICATION === 'google') {
      return res.status(400).json({message:'Verify your email with Google on the registration page.'});
    }
    if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email.trim()) ||
        typeof password !== 'string' || typeof name !== 'string' || !name.trim() || name.length > 100) {
      return res.status(400).json({message:'Enter a valid name, email address and password.'});
    }
    if (email.trim().toLowerCase() === process.env.INITIAL_ADMIN_EMAIL?.toLowerCase()) {
      return res.status(403).json({message:'This address is reserved.'});
    }
    // Basic validation
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }
    if (role && !['jobseeker','recruiter'].includes(role)) {
      return res.status(403).json({ success: false, message: 'Admin accounts cannot be self-registered.' });
    }

    // Check if email already registered
    const existing = await User.findOne({ email: email.trim().toLowerCase() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'An account with this email already exists.' });
    }

    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) return res.status(503).json({message:'Email registration is unavailable. Try Google sign-in or the demo.'});
    // Generate OTP
    const otp = generateOTP();

    // Delete any existing OTP for this email (upsert)
    await OTP.findOneAndDelete({ email: email.trim().toLowerCase() });

    // Store OTP + pending user data
    await OTP.create({
      email: email.trim().toLowerCase(),
      otp,
      userData: { name, email: email.trim().toLowerCase(), passwordHash: await require('bcryptjs').hash(password,10), role: role || 'jobseeker', phone, companyName },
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

    if (typeof email !== 'string' || typeof otp !== 'string' || !email || !otp) {
      return res.status(400).json({ success: false, message: 'Email and OTP are required.' });
    }

    // Find OTP record
    const otpRecord = await OTP.findOne({ email: email.trim().toLowerCase() });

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

    if (await User.exists({email:otpRecord.email})) {
      return res.status(409).json({message:'This account already exists. Please sign in.'});
    }
    // Create the user
    const { userData } = otpRecord;
    const user = new User({
      name: userData.name,
      email: userData.email,
      password: userData.passwordHash || userData.password,
      role: userData.role,
      phone: userData.phone || '',
      companyName: userData.companyName || '',
      isActive: true,
      isVerified: true,
    });

    user.$locals.pendingHash = !!userData.passwordHash;
    await user.save();
    // Clean up OTP
    await OTP.deleteOne({ _id: otpRecord._id });

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: 'Email verified! Account created successfully.',
      token,
      user: user.toObject({transform: (_doc,obj)=>{delete obj.password;return obj;}}),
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

    const otpRecord = await OTP.findOne({ email: email.trim().toLowerCase() });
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

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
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

    if (user.mustChangePassword) {
      const next = req.body.newPassword;
      if (!next) return res.json({requiresPasswordChange:true});
      if (typeof next !== 'string' || next.trim().length < 12 || Buffer.byteLength(next) > 72 ||
          await user.matchPassword(next)) {
        return res.status(400).json({message:'Choose a different password of at least 12 characters and at most 72 bytes.'});
      }
      const hash = await require('bcryptjs').hash(next, 12);
      const updated = await User.updateOne({_id:user._id, password:user.password, mustChangePassword:true, isActive:true},
        {$set:{password:hash,mustChangePassword:false}});
      if (!updated.modifiedCount) return res.status(409).json({message:'Sign in again with your new password.'});
      user.mustChangePassword = false;
    }
    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: 'Login successful!',
      token,
      user: user.toObject({transform: (_doc,obj)=>{delete obj.password;return obj;}}),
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

    if (role && !['jobseeker','recruiter'].includes(role)) return res.status(400).json({message:'Invalid account type.'});
    if (typeof idToken !== 'string' || !idToken || idToken.length > 16000) {
      return res.status(400).json({ success: false, message: 'Firebase ID token is required.' });
    }

    // Verify the Firebase ID token with firebase-admin
    let decoded;
    try {
      decoded = await verifyFirebaseToken(idToken);
    } catch (verifyErr) {
      if (verifyErr.code === 'missing-project') return res.status(503).json({message:'Google sign-in is temporarily unavailable.'});
      return res.status(401).json({success:false,message:'Google could not verify this sign-in. Please try again.'});
    }

    const { uid: googleId, email, name, picture } = decoded;

    if (!email || !decoded.email_verified || decoded.firebase?.sign_in_provider!=='google.com') {
      return res.status(400).json({ success: false, message: 'Could not retrieve email from Google account.' });
    }

    const registration = req.body.registration;
    if (registration && (typeof registration.email !== 'string' ||
        registration.email.trim().toLowerCase() !== email.trim().toLowerCase())) {
      return res.status(400).json({message:'Choose the Google account matching the email you entered.'});
    }
    if (registration && (typeof registration.password !== 'string' || registration.password.length < 6 ||
        Buffer.byteLength(registration.password)>72 || typeof registration.name !== 'string' ||
        !registration.name.trim() || registration.name.length > 100)) {
      return res.status(400).json({message:'Check your name and password.'});
    }
    if (email.trim().toLowerCase() === process.env.INITIAL_ADMIN_EMAIL?.toLowerCase()) {
      return res.status(403).json({message:'Use email and password to sign in to this account.'});
    }
    // Find existing user or create a new one
    let user = await User.findOne({ email: email.trim().toLowerCase() });
    let isNewUser = false;

    if (user) {
      if (user.role === 'admin' || user.sampleOwner || !user.isActive || (user.googleId && user.googleId !== googleId)) {
        return res.status(403).json({message:'Google sign-in is unavailable for this account.'});
      }
      if (registration) return res.status(409).json({message:'An account already exists. Use Sign In instead.'});
      // Keep the original account role on all returning logins.
      let changed = false;
      if (!user.googleId)      { user.googleId = googleId; changed = true; }
      if (!user.profileImage)  { user.profileImage = picture || ''; changed = true; }
      if (changed) await user.save();
    } else {
      // New user — create account (no password needed for Google users)
      isNewUser = true;
      user = await User.create({
        name:         registration?.name.trim() || name || email.split('@')[0],
        ...(registration ? {password:registration.password} : {}),
        phone:        typeof registration?.phone === 'string' ? registration.phone : '',
        companyName:  role === 'recruiter' && typeof registration?.companyName === 'string' ? registration.companyName : '',
        email:        email.trim().toLowerCase(),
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
      user: user.toObject({transform: (_doc,obj)=>{delete obj.password;return obj;}}),
    });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({message:'Account already created. Please sign in.'});
    console.error('Firebase Google Auth Error:', error.code || error.name);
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
    if (phone !== undefined) user.phone = phone;
    if (bio !== undefined) user.bio = bio;
    if (skills !== undefined) {
      const list=Array.isArray(skills) ? skills : skills.trim().startsWith('[') ? JSON.parse(skills) : skills.split(',');
      user.skills=list.map(s=>s.trim()).filter(Boolean);
    }
    if (education) user.education = typeof education === 'string' ? JSON.parse(education) : education;
    if (experience) user.experience = typeof experience === 'string' ? JSON.parse(experience) : experience;
    if (companyName !== undefined) user.companyName = companyName;
    if (companyWebsite !== undefined) user.companyWebsite = companyWebsite;
    if (companyDescription !== undefined) user.companyDescription = companyDescription;
    if (companyLocation !== undefined) user.companyLocation = companyLocation;
    if (industry !== undefined) user.industry = industry;

    if(req.files?.resume)user.resume=await require('../models/Resume').saveResume(user._id,req.files.resume[0]);

    // Profile image → uploaded to Cloudinary, .path is the full Cloudinary URL
    if (req.files?.profileImage) user.profileImage = req.files.profileImage[0].path;
    else if (req.file?.fieldname === 'profileImage') user.profileImage = req.file.path;

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully!',
      user: user.toObject({transform: (_doc,obj)=>{delete obj.password;return obj;}}),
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
