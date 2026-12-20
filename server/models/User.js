// models/User.js
// Mongoose schema for User (Job Seeker, Recruiter, Admin)

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const EducationSchema = new mongoose.Schema({
  degree: { type: String },
  institution: { type: String },
  year: { type: String },
}, { _id: false });

const ExperienceSchema = new mongoose.Schema({
  title: { type: String },
  company: { type: String },
  duration: { type: String },
  description: { type: String },
}, { _id: false });

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    password: {
      type: String,
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // Don't return password in queries by default
    },
    role: {
      type: String,
      enum: ['jobseeker', 'recruiter', 'admin'],
      default: 'jobseeker',
    },
    phone: {
      type: String,
      trim: true,
    },
    profileImage: {
      type: String,
      default: '',
    },
    // Job Seeker specific fields
    skills: [{ type: String }],
    education: [EducationSchema],
    experience: [ExperienceSchema],
    resume: {
      type: String, // File path
      default: '',
    },
    bio: {
      type: String,
      maxlength: [500, 'Bio cannot exceed 500 characters'],
    },
    // Recruiter specific fields
    companyName: { type: String },
    companyWebsite: { type: String },
    companyDescription: { type: String },
    companyLocation: { type: String },
    industry: { type: String },
    isActive: {
      type: Boolean,
      default: true,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    sampleOwner: { type:Boolean, default:false },
    mustChangePassword: { type:Boolean, default:false },
    googleId: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt
  }
);

// Hash password before saving
UserSchema.pre('save', async function (next) {
  // Only hash if password is modified
  if (this.$locals.pendingHash || !this.isModified('password')) return next();

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Method to compare password
UserSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', UserSchema);
