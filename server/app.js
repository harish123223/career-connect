// app.js
// Express application setup with middleware and routes

const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');

const app = express();

// ─── CORS Configuration ────────────────────────────────────────────────────
app.use(cors({
  origin: require('./config/origins'),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Keep the process reachable during a database outage. Readiness is
// reported separately so no client mistakes a retry for a successful write.
const mongoose = require('mongoose');
app.get('/', (_req,res) => res.json({service:'CareerConnect',health:'/api/health'}));
app.use('/api', (_req,res,next) => {
  if (mongoose.connection.readyState === 1) return next();
  res.set('Retry-After','15').status(503).json({
    success:false,message:'Database unavailable. Please retry shortly or open the demo.'
  });
});
app.get('/api/health', (_req,res) => {
  res.json({success:true,message:'CareerConnect API is running',timestamp:new Date().toISOString()});
});

// ─── Body Parsers ──────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ─── HTTP Logger (development only) ───────────────────────────────────────
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// ─── Static Files (serve uploaded files) ──────────────────────────────────
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ─── API Routes ────────────────────────────────────────────────────────────
app.get('/api/resumes/:id', require('./middleware/authMiddleware').protect, require('./models/Resume').download);
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/jobs', require('./routes/jobRoutes'));
app.use('/api/applications', require('./routes/applicationRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/contact', require('./routes/contactRoutes'));
app.use('/api/chat',   require('./routes/chatRoutes'));

// ─── 404 Handler ───────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found.` });
});

// ─── Global Error Handler ──────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled Error:', err.stack);

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

module.exports = app;
