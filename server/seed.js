// server/seed.js
// Run once to create admin, demo seeker, and demo recruiter accounts
// Usage: node seed.js

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Job = require('./models/Job');
const connectDB = require('./config/database');

const seed = async () => {
  if (process.env.NODE_ENV === 'production' || !/^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(process.env.MONGO_URI||'')) {
    throw new Error('Sample accounts are limited to a local development database.');
  }
  await connectDB();

  console.log('🌱 Seeding database...\n');

  if(await User.exists({}) || await Job.exists({})) {
    throw new Error('Use an empty local database to avoid changing existing accounts or jobs.');
  }

  // ─── Admin ──────────────────────────────────────────
  const admin = await User.create({
    name: 'Admin User',
    email: 'admin@careerconnect.com',
    password: 'admin123',
    role: 'admin',
    isActive: true,
  });
  console.log('✅ Admin created:');
  console.log('   Email   : admin@careerconnect.com');
  console.log('   Password: admin123\n');

  // ─── Demo Recruiter ──────────────────────────────────
  const recruiter = await User.create({
    name: 'TechCorp HR',
    email: 'recruiter@demo.com',
    password: 'demo123',
    role: 'recruiter',
    companyName: 'TechCorp India',
    companyWebsite: 'https://techcorp.in',
    companyDescription: 'A leading technology company building next-gen software solutions.',
    companyLocation: 'Chennai, Tamil Nadu',
    industry: 'Technology',
    isActive: true,
  });
  console.log('✅ Recruiter created:');
  console.log('   Email   : recruiter@demo.com');
  console.log('   Password: demo123\n');

  // ─── Demo Job Seeker ─────────────────────────────────
  await User.create({
    name: 'Harish S',
    email: 'seeker@demo.com',
    password: 'demo123',
    role: 'jobseeker',
    phone: '+91 98765 43210',
    bio: 'Passionate full-stack developer with experience in MERN stack and cloud technologies.',
    skills: ['React.js', 'Node.js', 'MongoDB', 'Express.js', 'JavaScript', 'Python'],
    education: [{ degree: 'B.E. Computer Science & Engineering', institution: 'SCAD College of Engineering', year: '2023 – 2027' }],
    experience: [{ title: 'Full Stack Intern', company: 'Infosys Springboard', duration: 'May 2024 – July 2024', description: 'Worked on React.js and Node.js projects.' }],
    isActive: true,
  });
  console.log('✅ Job Seeker created:');
  console.log('   Email   : seeker@demo.com');
  console.log('   Password: demo123\n');

  // ─── Demo Jobs ────────────────────────────────────────
  const demoJobs = [
    {
      title: 'React.js Developer',
      description: 'We are looking for a skilled React.js developer to join our growing team. You will work on cutting-edge web applications serving thousands of users.\n\nYou will collaborate with designers and backend engineers to deliver exceptional user experiences.',
      requirements: '• Strong proficiency in React.js and modern JavaScript (ES6+)\n• Experience with state management (Redux or Context API)\n• Familiarity with RESTful APIs and Axios\n• Understanding of HTML, CSS, and responsive design\n• Experience with Git version control',
      company: 'TechCorp India',
      location: 'Chennai, Tamil Nadu',
      jobType: 'Full-time',
      salary: { min: 500000, max: 900000, display: '₹5L – ₹9L per year' },
      experience: '1-3 years',
      skills: ['React.js', 'JavaScript', 'Redux', 'CSS', 'Git'],
      category: 'Technology',
      openings: 2,
      createdBy: recruiter._id,
    },
    {
      title: 'Backend Node.js Engineer',
      description: 'Join our backend team to build scalable REST APIs using Node.js and Express. You will design and implement microservices that power our flagship products.',
      requirements: '• Proficiency in Node.js and Express.js\n• Experience with MongoDB and Mongoose\n• Understanding of JWT authentication and security best practices\n• Familiarity with Docker and cloud deployments',
      company: 'TechCorp India',
      location: 'Remote',
      jobType: 'Remote',
      salary: { min: 600000, max: 1200000, display: '₹6L – ₹12L per year' },
      experience: '1-3 years',
      skills: ['Node.js', 'Express.js', 'MongoDB', 'REST APIs', 'Docker'],
      category: 'Technology',
      openings: 3,
      createdBy: recruiter._id,
    },
    {
      title: 'UI/UX Designer',
      description: 'We are seeking a creative UI/UX Designer who will be responsible for designing user-centric interfaces for our web and mobile applications.',
      requirements: '• Proficiency in Figma or Adobe XD\n• Strong understanding of UX principles and design thinking\n• Experience creating wireframes, prototypes, and design systems\n• Portfolio of previous design work required',
      company: 'TechCorp India',
      location: 'Bangalore, Karnataka',
      jobType: 'Full-time',
      salary: { min: 400000, max: 800000, display: '₹4L – ₹8L per year' },
      experience: '0-1 years',
      skills: ['Figma', 'UI Design', 'UX Research', 'Prototyping', 'Adobe XD'],
      category: 'Design',
      openings: 1,
      createdBy: recruiter._id,
    },
    {
      title: 'Full Stack Internship',
      description: 'A 6-month paid internship for students or fresh graduates eager to gain hands-on experience with the MERN stack. You will work alongside senior engineers on live projects.',
      requirements: '• Basic knowledge of JavaScript, React.js, or Node.js\n• Enthusiasm to learn and grow\n• Strong problem-solving attitude\n• Available for 6 months',
      company: 'TechCorp India',
      location: 'Chennai, Tamil Nadu',
      jobType: 'Internship',
      salary: { min: 150000, max: 250000, display: '₹15K – ₹25K per month' },
      experience: 'Fresher',
      skills: ['JavaScript', 'React.js', 'Node.js', 'HTML', 'CSS'],
      category: 'Technology',
      openings: 5,
      createdBy: recruiter._id,
    },
    {
      title: 'Data Analyst',
      description: 'We\'re looking for a data analyst to help us derive insights from large datasets. You will build dashboards, run queries, and present findings to stakeholders.',
      requirements: '• Proficiency in SQL and Excel\n• Experience with Python (Pandas, NumPy)\n• Familiarity with data visualization tools (Tableau, Power BI)\n• Strong analytical and communication skills',
      company: 'TechCorp India',
      location: 'Mumbai, Maharashtra',
      jobType: 'Full-time',
      salary: { min: 450000, max: 750000, display: '₹4.5L – ₹7.5L per year' },
      experience: '0-1 years',
      skills: ['SQL', 'Python', 'Excel', 'Tableau', 'Data Visualization'],
      category: 'Technology',
      openings: 2,
      createdBy: recruiter._id,
    },
    {
      title: 'Digital Marketing Executive',
      description: 'Drive our online marketing campaigns across SEO, SEM, and social media. You will analyze performance data and optimize campaigns to maximize ROI.',
      requirements: '• Experience with Google Ads and Meta Ads\n• Understanding of SEO principles\n• Familiarity with analytics tools (Google Analytics, Search Console)\n• Creative mindset with strong written communication',
      company: 'TechCorp India',
      location: 'Chennai, Tamil Nadu',
      jobType: 'Full-time',
      salary: { min: 300000, max: 600000, display: '₹3L – ₹6L per year' },
      experience: '0-1 years',
      skills: ['SEO', 'Google Ads', 'Social Media', 'Analytics', 'Content Marketing'],
      category: 'Marketing',
      openings: 1,
      createdBy: recruiter._id,
    },
  ];

  await Job.insertMany(demoJobs);
  console.log(`✅ ${demoJobs.length} demo jobs created\n`);

  console.log('🎉 Database seeded successfully!');
  console.log('\n─── Login Credentials ───────────────────────');
  console.log('Admin    : admin@careerconnect.com / admin123');
  console.log('Recruiter: recruiter@demo.com       / demo123');
  console.log('Seeker   : seeker@demo.com          / demo123');
  console.log('─────────────────────────────────────────────\n');

  process.exit(0);
};

seed().catch((err) => {
  console.error('Seeder Error:', err);
  process.exit(1);
});
