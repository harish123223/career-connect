// Optional first deployment setup. No passwords, public signup or reset endpoints.
const User = require('../models/User');
const Job = require('../models/Job');
const mongoose = require('mongoose');
const samples = [
  ['React Developer', 'Chennai', 'Full-time', 'Technology', 'React,JavaScript,CSS,REST APIs', 4, 6,
    'Build a responsive dashboard for job seekers. Add filters, connect the results to a REST API and test keyboard navigation.'],
  ['Java Backend Developer', 'Coimbatore', 'Full-time', 'Technology', 'Java,Spring Boot,MySQL,Git', 4, 7,
    'Implement order tracking endpoints in Spring Boot. Design MySQL tables and write tests for duplicate orders and cancellations.'],
  ['Python Data Analyst', 'Bengaluru', 'Full-time', 'Technology', 'Python,SQL,Excel,Power BI', 4, 6,
    'Clean sales exports, reconcile duplicate orders and prepare a weekly report explaining regional trends.'],
  ['Full Stack Developer Intern', 'Tirunelveli', 'Internship', 'Technology', 'React,Node.js,Express,MongoDB', 1.8, 2.4,
    'Build a booking form and its Express API with a mentor. Validate requests, save bookings in MongoDB and display confirmation messages.'],
  ['UI/UX Designer', 'Remote', 'Remote', 'Design', 'Figma,Wireframing,Prototyping,Accessibility', 3, 5,
    'Design a mobile onboarding flow in Figma. Run a short usability study and revise the prototype based on feedback.'],
  ['QA Test Engineer', 'Hyderabad', 'Full-time', 'Engineering', 'Manual Testing,SQL,Postman,Playwright', 3, 5,
    'Test checkout and refunds on desktop and mobile. Document reproducible defects and automate a smoke test for the release team.'],
  ['Flutter Developer Intern', 'Chennai', 'Internship', 'Technology', 'Flutter,Dart,REST APIs,Git', 1.44, 2.16,
    'Create an Android task list with offline storage. Sync updates after connection loss and test the app on different screen sizes.'],
  ['Digital Marketing Associate', 'Coimbatore', 'Full-time', 'Marketing', 'SEO,Content Writing,Google Analytics,Excel', 3, 4,
    'Research search terms for a small online shop. Write product copy and compare weekly visits and conversions across campaigns.'],
];

async function seedJobs() {
  const migrations = mongoose.connection.collection('setup_history');
  const key = 'practice-jobs-v1';
  if (await migrations.findOne({ _id: key })) return;
  const email = 'practice-recruiter@example.invalid';
  const owner = await User.findOneAndUpdate({email}, {$setOnInsert:{
    email, name:'CareerConnect Practice', companyName:'CareerConnect Practice',
    role:'recruiter', isActive:false, isVerified:false, sampleOwner:true
  }}, {upsert:true, new:true, runValidators:true});
  if (!owner.sampleOwner || owner.isActive || owner.role !== 'recruiter') throw new Error('Sample owner conflict');
  for (const [title,location,jobType,category,stack,low,high,detail] of samples) {
    const skills = stack.split(',');
    const display = jobType === 'Internship'
      ? '₹' + Math.round(low*100000/12).toLocaleString('en-IN') + '–' + Math.round(high*100000/12).toLocaleString('en-IN') + ' / month'
      : '₹' + low + '–' + high + ' lakh / year';
    const job = { title, company:'CareerConnect · Sample job', createdBy:owner._id, isSample:true,
      location, category, jobType, skills, experience:'Fresher', openings:2, isActive:true,
      description:'Practice listing only. No employer is hiring through this post. Applications use a sample resume.\n\n' + detail,
      requirements:'Show a student project or internship using ' + skills.join(', ') + '. Explain one problem you solved and how you tested the result.',
      salary:{min:Math.round(low*100000), max:Math.round(high*100000), display, currency:'INR'} };
    await Job.updateOne({createdBy:owner._id, title, isSample:true}, {$setOnInsert:job}, {upsert:true, runValidators:true});
  }
  await migrations.updateOne({_id:key},{$setOnInsert:{completedAt:new Date()}},{upsert:true});
  console.log('Practice listings ready');
}

async function provision() {
  const email = process.env.INITIAL_ADMIN_EMAIL?.toLowerCase().trim();
  const hash = process.env.INITIAL_ADMIN_HASH;
  if (email && hash) {
    if (!/^\$2[aby]\$\d\d\$[./A-Za-z0-9]{53}$/.test(hash)) throw new Error('Invalid admin hash format');
    const account = await User.findOneAndUpdate({email}, {$setOnInsert:{
      name:'CareerConnect Admin', email, role:'admin', password:hash, mustChangePassword:true,
      isActive:true, isVerified:false
    }}, {upsert:true, new:true, runValidators:true});
    if (account.role !== 'admin') throw new Error('Admin email already in use');
    console.log('Administrator provisioned');
  }
  if (process.env.ADD_PRACTICE_JOBS === 'true') await seedJobs();
}
module.exports = provision;
