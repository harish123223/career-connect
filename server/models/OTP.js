// models/OTP.js
// Stores temporary OTPs for email verification during registration

const mongoose = require('mongoose');

const OTPSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    lowercase: true,
  },
  otp: {
    type: String,
    required: true,
  },
  // Pending user data stored until OTP verified
  userData: {
    type: Object,
    required: true,
  },
  expiresAt: {
    type: Date,
    required: true,
    default: () => new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
  },
});

// Auto-delete expired OTPs using MongoDB TTL index
OTPSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
// One OTP per email at a time
OTPSchema.index({ email: 1 }, { unique: true });

module.exports = mongoose.model('OTP', OTPSchema);
