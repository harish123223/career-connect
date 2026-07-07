// middleware/uploadMiddleware.js
// How this works:
//   - multer reads the uploaded file into memory (as a buffer)
//   - We then upload that buffer directly to Cloudinary using upload_stream
//   - This avoids ANY third-party adapter package and all peer dependency issues
//   - Resumes (PDF/DOC) still go to local disk as before

const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');
const cloudinary = require('cloudinary').v2;

// Configure Cloudinary from .env
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ── multer: memory storage (file goes into req.file.buffer) ───────────────
const memoryStorage = multer.memoryStorage();

// ── multer: disk storage for resumes ──────────────────────────────────────
const resumeDir = path.join(__dirname, '..', 'uploads', 'resumes');
if (!fs.existsSync(resumeDir)) fs.mkdirSync(resumeDir, { recursive: true });

const diskStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, resumeDir),
  filename:    (req, file, cb) => {
    const userId = req.user ? req.user._id : 'unknown';
    const ext    = path.extname(file.originalname);
    cb(null, `resume_${userId}_${Date.now()}${ext}`);
  },
});

// ── File type filters ──────────────────────────────────────────────────────
const imageFilter = (req, file, cb) => {
  const allowed = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
  if (allowed.includes(path.extname(file.originalname).toLowerCase())) {
    cb(null, true);
  } else {
    cb(new Error('Profile image must be JPG, JPEG, PNG, GIF, or WEBP.'), false);
  }
};

const resumeFilter = (req, file, cb) => {
  const allowed = ['.pdf', '.doc', '.docx'];
  if (allowed.includes(path.extname(file.originalname).toLowerCase())) {
    cb(null, true);
  } else {
    cb(new Error('Resume must be PDF, DOC, or DOCX.'), false);
  }
};

const MAX_SIZE = parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024;

// ── Helper: upload a buffer to Cloudinary and return the secure URL ────────
const uploadBufferToCloudinary = (buffer, folder) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, transformation: [{ width: 400, height: 400, crop: 'fill' }] },
      (error, result) => {
        if (error) reject(error);
        else resolve(result.secure_url); // e.g. https://res.cloudinary.com/...
      }
    );
    stream.end(buffer);
  });
};

// ── Middleware: upload single profile image to Cloudinary ──────────────────
const uploadProfileImage = (req, res, next) => {
  const multerSingle = multer({
    storage: memoryStorage,
    fileFilter: imageFilter,
    limits: { fileSize: MAX_SIZE },
  }).single('profileImage');

  multerSingle(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    // If no file uploaded, just continue
    if (!req.file) return next();

    try {
      const url = await uploadBufferToCloudinary(req.file.buffer, 'careerconnect/profiles');
      req.file.cloudinaryUrl = url; // attach URL so controller can use it
      next();
    } catch (uploadErr) {
      console.error('Cloudinary upload error:', uploadErr);
      return res.status(500).json({ success: false, message: 'Image upload to Cloudinary failed.' });
    }
  });
};

// ── Middleware: upload resume to disk ──────────────────────────────────────
const uploadResume = (req, res, next) => {
  const multerSingle = multer({
    storage: diskStorage,
    fileFilter: resumeFilter,
    limits: { fileSize: MAX_SIZE },
  }).single('resume');

  multerSingle(req, res, (err) => {
    if (err) return res.status(400).json({ success: false, message: err.message });
    next();
  });
};

// ── Middleware: handle BOTH fields in profile update ──────────────────────
// profileImage → Cloudinary (memory → upload_stream)
// resume       → local disk
const uploadMultiple = (req, res, next) => {
  // Step 1: use memory storage for both fields first
  const multerFields = multer({
    storage: memoryStorage,
    limits: { fileSize: MAX_SIZE },
  }).fields([
    { name: 'profileImage', maxCount: 1 },
    { name: 'resume',       maxCount: 1 },
  ]);

  multerFields(req, res, async (err) => {
    if (err) return res.status(400).json({ success: false, message: err.message });

    try {
      // Step 2: if profileImage exists, upload buffer to Cloudinary
      if (req.files?.profileImage?.[0]) {
        const imgFile = req.files.profileImage[0];
        const ext = path.extname(imgFile.originalname).toLowerCase();
        const allowedImgExts = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
        if (!allowedImgExts.includes(ext)) {
          return res.status(400).json({ success: false, message: 'Profile image must be JPG, JPEG, PNG, GIF, or WEBP.' });
        }
        const url = await uploadBufferToCloudinary(imgFile.buffer, 'careerconnect/profiles');
        // Replace the file entry with a simple object the controller can read
        req.files.profileImage[0].cloudinaryUrl = url;
        req.files.profileImage[0].path = url; // controller uses .path
      }

      // Step 3: if resume exists, save buffer to disk manually
      if (req.files?.resume?.[0]) {
        const resumeFile = req.files.resume[0];
        const ext = path.extname(resumeFile.originalname).toLowerCase();
        const allowedResumeExts = ['.pdf', '.doc', '.docx'];
        if (!allowedResumeExts.includes(ext)) {
          return res.status(400).json({ success: false, message: 'Resume must be PDF, DOC, or DOCX.' });
        }
        const userId   = req.user ? req.user._id : 'unknown';
        const filename = `resume_${userId}_${Date.now()}${ext}`;
        const filepath = path.join(resumeDir, filename);
        fs.writeFileSync(filepath, resumeFile.buffer);
        req.files.resume[0].filename = filename; // controller uses .filename
      }

      next();
    } catch (uploadErr) {
      console.error('Upload error:', uploadErr);
      return res.status(500).json({ success: false, message: 'File upload failed.' });
    }
  });
};

module.exports = { uploadProfileImage, uploadResume, uploadMultiple, cloudinary };
